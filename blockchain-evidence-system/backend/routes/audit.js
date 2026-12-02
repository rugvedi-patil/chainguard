const express = require('express');
const router = express.Router();
const AuditLog = require('../utils/workspaceModel')(require('../models/AuditLog'));
const { authenticate, authorize } = require('../middleware/auth');
const { getRecentEvents } = require('../utils/blockchain');

// GET /api/audit/logs
router.get('/logs', authenticate, authorize('ADMIN', 'AUDITOR'), async (req, res) => {
  try {
    const { action, severity, status, page = 1, limit = 50, targetResource } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (severity) filter.severity = severity;
    if (status) filter.status = status;
    if (targetResource) filter.targetResource = targetResource;

    const selectedCase = req.query.caseId;
    const Case = require('../utils/workspaceModel')(require('../models/Case'));
    const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));
    const mongoose = require('mongoose');

    if (selectedCase === 'system') {
      filter.targetResource = { $in: ['USER', 'SYSTEM'] };
      filter['details.caseId'] = null;
    } else if (selectedCase) {
      if (!mongoose.isValidObjectId(selectedCase)) {
        return res.status(400).json({ error: 'Invalid case ID' });
      }

      const caseDoc = await Case.findById(selectedCase).select('_id');
      if (!caseDoc) {
        return res.status(404).json({ error: 'Case not found' });
      }

      const evidenceIds = await Evidence.find({
        caseId: caseDoc._id
      }).distinct('_id');

      filter.$or = [
        { targetResource: 'CASE', targetId: caseDoc._id },
        { targetResource: 'EVIDENCE', targetId: { $in: evidenceIds } },
        { 'details.caseId': caseDoc._id },
        { 'details.caseId': selectedCase }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await AuditLog.countDocuments(filter);
    const logs = await AuditLog.find(filter)
      .populate('performedBy', 'name email role walletAddress')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({ logs, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/audit/blockchain
router.get('/blockchain', authenticate, authorize('ADMIN', 'AUDITOR', 'FORENSIC'), async (req, res) => {
  try {
    const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));
    const Case = require('../utils/workspaceModel')(require('../models/Case'));

    const filter = {
      isDeleted: false,
      blockchainTx: { $exists: true, $nin: [null, ''] }
    };

    if (req.user.role === 'FORENSIC') {
      const cases = await Case.find({
        assignedForensic: req.user._id
      }).select('_id');

      filter.caseId = { $in: cases.map(c => c._id) };
    }

    const records = await Evidence.find(filter)
      .select('evidenceId fileHash ipfsCID blockchainTx blockchainBlock blockchainTimestamp')
      .sort({ blockchainBlock: -1 })
      .limit(100)
      .lean();

    const events = records.map(e => ({
      evidenceId: e.evidenceId,
      fileHash: e.fileHash,
      ipfsCID: e.ipfsCID,
      txHash: e.blockchainTx,
      blockNumber: e.blockchainBlock,
      timestamp: e.blockchainTimestamp
    }));

    res.json({ events, count: await Evidence.countDocuments(filter) });
  } catch {
    res.status(500).json({ error: 'Unable to retrieve blockchain records' });
  }
});

// GET /api/audit/custody/:evidenceId
router.get('/custody/:evidenceId', authenticate, authorize('ADMIN', 'AUDITOR', 'FORENSIC'), async (req, res) => {
  try {
    const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));
    const evidence = await Evidence.findById(req.params.evidenceId)
      .populate('chainOfCustody.performedBy', 'name email role walletAddress')
      .populate('uploadedBy', 'name email role')
      .populate('verifiedBy', 'name email role');

    if (!evidence) return res.status(404).json({ error: 'Evidence not found' });

    res.json({ chainOfCustody: evidence.chainOfCustody, evidence });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/audit/stats
router.get('/stats', authenticate, authorize('ADMIN', 'AUDITOR'), async (req, res) => {
  try {
    const [
      total, critical, byAction, byResource, recentCritical
    ] = await Promise.all([
      AuditLog.countDocuments(),
      AuditLog.countDocuments({ severity: 'CRITICAL' }),
      AuditLog.aggregate([{ $group: { _id: '$action', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      AuditLog.aggregate([{ $group: { _id: '$targetResource', count: { $sum: 1 } } }]),
      AuditLog.find({ severity: 'CRITICAL' }).sort({ createdAt: -1 }).limit(5)
        .populate('performedBy', 'name email')
    ]);

    res.json({ total, critical, byAction, byResource, recentCritical });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
