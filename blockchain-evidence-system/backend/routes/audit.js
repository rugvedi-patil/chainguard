const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');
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
router.get('/blockchain', authenticate, authorize('ADMIN', 'AUDITOR'), async (req, res) => {
  try {
    const { fromBlock = 0 } = req.query;
    const events = await getRecentEvents(parseInt(fromBlock));
    res.json({ events, count: events.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/audit/custody/:evidenceId
router.get('/custody/:evidenceId', authenticate, authorize('ADMIN', 'AUDITOR', 'FORENSIC'), async (req, res) => {
  try {
    const Evidence = require('../models/Evidence');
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
