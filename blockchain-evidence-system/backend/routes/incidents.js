const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const scoped = require('../utils/workspaceModel');
const Incident = scoped(require('../models/Incident'));
const AuditLog = scoped(require('../models/AuditLog'));
const Evidence = scoped(require('../models/Evidence'));
const Case = scoped(require('../models/Case'));

const { authenticate, authorize } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');

const categories = [
  'SUSPICIOUS_ACTIVITY',
  'UNAUTHORIZED_ACCESS',
  'INTEGRITY_VIOLATION',
  'CUSTODY_VIOLATION',
  'POLICY_VIOLATION',
  'OTHER'
];

const severities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

router.get('/', authenticate,
  authorize('ADMIN', 'AUDITOR'), async (req, res) => {
    try {
      const incidents = await Incident.find()
        .populate('reportedBy', 'name role')
        .populate('caseId', 'title caseNumber')
        .populate('evidenceId', 'evidenceId originalName')
        .populate('auditLog', 'action severity createdAt')
        .populate('history.performedBy', 'name role')
        .sort({ createdAt: -1 })
        .limit(100);

      res.json({ incidents });
    } catch {
      res.status(500).json({ error: 'Unable to retrieve incidents' });
    }
});

router.post('/', authenticate,
  authorize('AUDITOR'), async (req, res) => {
    try {
      const { auditLogId, category, severity } = req.body;
      const observations = String(req.body.observations || '').trim();

      if (!mongoose.isValidObjectId(auditLogId) ||
          !categories.includes(category) ||
          !severities.includes(severity) ||
          observations.length < 10 ||
          observations.length > 4000) {
        return res.status(400).json({ error: 'Invalid incident details' });
      }

      const log = await AuditLog.findById(auditLogId);

      if (!log) {
        return res.status(404).json({ error: 'Audit record not found' });
      }

      let caseId = null;
      let evidenceId = null;

      if (log.targetResource === 'CASE' && log.targetId) {
        const record = await Case.findById(log.targetId);
        if (record) caseId = record._id;
      }

      if (log.targetResource === 'EVIDENCE' && log.targetId) {
        const evidence = await Evidence.findById(log.targetId);
        if (evidence) {
          evidenceId = evidence._id;
          caseId = evidence.caseId;
        }
      }

      const incident = await Incident.create({
        auditLog: log._id,
        caseId,
        evidenceId,
        reportedBy: req.user._id,
        category,
        severity,
        observations,
        history: [{
          status: 'OPEN',
          notes: observations,
          performedBy: req.user._id
        }]
      });

      await createAuditLog({
        action: 'INCIDENT_REPORTED',
        performedBy: req.user._id,
        performedByEmail: req.user.email,
        performedByRole: req.user.role,
        targetResource: 'SYSTEM',
        targetId: incident._id,
        severity,
        details: { incidentId: incident._id, caseId, evidenceId }
      });

      res.status(201).json({ incident });

    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          error: 'This audit action has already been flagged'
        });
      }

      res.status(500).json({ error: 'Unable to submit incident' });
    }
});

router.patch('/:id', authenticate,
  authorize('ADMIN'), async (req, res) => {
    try {
      const { status } = req.body;
      const notes = String(req.body.notes || '').trim();

      if (!mongoose.isValidObjectId(req.params.id) ||
          !['INVESTIGATING', 'RESOLVED'].includes(status) ||
          notes.length < 10 ||
          notes.length > 4000) {
        return res.status(400).json({
          error: 'A valid status and investigation notes are required'
        });
      }

      const previous = status === 'INVESTIGATING'
        ? 'OPEN'
        : 'INVESTIGATING';

      const incident = await Incident.findOneAndUpdate(
        { _id: req.params.id, status: previous },
        {
          $set: { status },
          $push: {
            history: {
              status,
              notes,
              performedBy: req.user._id,
              timestamp: new Date()
            }
          }
        },
        { new: true, runValidators: true }
      );

      if (!incident) {
        return res.status(409).json({
          error: 'Incident unavailable or invalid status transition'
        });
      }

      await createAuditLog({
        action: 'INCIDENT_UPDATED',
        performedBy: req.user._id,
        performedByEmail: req.user.email,
        performedByRole: req.user.role,
        targetResource: 'SYSTEM',
        targetId: incident._id,
        severity: incident.severity,
        details: { status, notes, caseId: incident.caseId }
      });

      res.json({ incident });

    } catch {
      res.status(500).json({ error: 'Unable to update incident' });
    }
});

module.exports = router;
