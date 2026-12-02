const express = require('express');
const router = express.Router();
const Case = require('../utils/workspaceModel')(require('../models/Case'));
const { canAccessCase, requireCaseAccess } =
  require('../middleware/caseAccess');
const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));
const { authenticate, authorize } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');

// GET /api/cases
router.get('/', authenticate, authorize('ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'), async (req, res) => {
  try {
    const { status, priority, category, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role === 'POLICE')
      filter.assignedOfficer = req.user._id;

    if (req.user.role === 'FORENSIC')
      filter.assignedForensic = req.user._id;
    if (status)   filter.status   = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const total = await Case.countDocuments(filter);
    const cases = await Case.find(filter)
      .populate('assignedOfficer', 'name email badgeNumber')
      .populate('assignedForensic', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({ cases, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('GET /cases error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cases
router.post('/', authenticate, authorize('ADMIN', 'POLICE'), async (req, res) => {
  try {
    const { title, description, incidentDate, location, priority, category, tags } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Case title is required' });
    }
    if (!incidentDate) {
      return res.status(400).json({ error: 'Incident date is required' });
    }

    const newCase = new Case({
      title: title.trim(),
      description: description?.trim(),
      incidentDate: new Date(incidentDate),
      location:     location?.trim(),
      priority:     priority  || 'MEDIUM',
      category:     category  || 'OTHER',
      tags:         tags      || [],
      assignedOfficer: req.user._id
    });

    await newCase.save();

    // Populate officer details before returning
    await newCase.populate('assignedOfficer', 'name email badgeNumber');

    await createAuditLog({
      action:          'CASE_CREATE',
      performedBy:     req.user._id,
      performedByEmail: req.user.email,
      performedByRole:  req.user.role,
      targetResource:  'CASE',
      targetId:        newCase._id,
      details:         { caseNumber: newCase.caseNumber, title },
      ipAddress:       req.ip,
      severity:        'MEDIUM'
    });

    res.status(201).json({ case: newCase });
  } catch (err) {
    console.error('POST /cases error:', err.message);
    // Surface Mongoose validation errors clearly
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Duplicate case number — please try again' });
    }
    res.status(500).json({ error: err.message });
  }
});

// GET /api/cases/stats/overview  — MUST be before /:id to avoid being caught by it
router.get('/stats/overview', authenticate, authorize('ADMIN', 'AUDITOR'), async (req, res) => {
  try {
    const [total, open, closed, underInvestigation] = await Promise.all([
      Case.countDocuments(),
      Case.countDocuments({ status: 'OPEN' }),
      Case.countDocuments({ status: 'CLOSED' }),
      Case.countDocuments({ status: 'UNDER_INVESTIGATION' })
    ]);
    res.json({ total, open, closed, underInvestigation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/cases/:id
router.get('/:id', authenticate, authorize('ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'), async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id)
      .populate('assignedOfficer', 'name email badgeNumber department')
      .populate('assignedForensic', 'name email')
      .populate('closedBy', 'name email');

    if (!caseDoc) return res.status(404).json({ error: 'Case not found' });

    if (!canAccessCase(req.user, caseDoc)) {
      return res.status(404).json({
        error: 'Case not found'
      });
    }

    const evidence = await Evidence.find({ caseId: caseDoc._id, isDeleted: false })
      .populate('uploadedBy', 'name email')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });

    await createAuditLog({
      action:          'CASE_VIEW',
      performedBy:     req.user._id,
      performedByEmail: req.user.email,
      performedByRole:  req.user.role,
      targetResource:  'CASE',
      targetId:        caseDoc._id,
      severity:        'LOW'
    });

    res.json({ case: caseDoc, evidence });
  } catch (err) {
    console.error('GET /cases/:id error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/cases/:id
router.put('/:id', authenticate,
  authorize('ADMIN', 'POLICE'), requireCaseAccess, async (req, res) => {
  try {
    const { status, priority, description, assignedForensic } = req.body;
    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) return res.status(404).json({ error: 'Case not found' });

    if (status)           caseDoc.status           = status;
    if (priority)         caseDoc.priority         = priority;
    if (description)      caseDoc.description      = description;
    if (assignedForensic) {
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({
          error: 'Only administrators can assign forensic officers'
        });
      }
      caseDoc.assignedForensic = assignedForensic;
    }

    if (status === 'CLOSED') {
      caseDoc.closedAt = new Date();
      caseDoc.closedBy = req.user._id;
    }

    await caseDoc.save();

    await createAuditLog({
      action:          'CASE_UPDATE',
      performedBy:     req.user._id,
      performedByEmail: req.user.email,
      performedByRole:  req.user.role,
      targetResource:  'CASE',
      targetId:        caseDoc._id,
      details:         { status, priority },
      severity:        'MEDIUM'
    });

    res.json({ case: caseDoc });
  } catch (err) {
    console.error('PUT /cases/:id error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
