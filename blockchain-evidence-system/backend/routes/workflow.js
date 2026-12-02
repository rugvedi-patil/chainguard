const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Case = require('../utils/workspaceModel')(require('../models/Case'));
const User = require('../utils/workspaceModel')(require('../models/User'));
const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));

const { authenticate, authorize } = require('../middleware/auth');
const { canAccessCase } = require('../middleware/caseAccess');
const { createAuditLog } = require('../utils/auditLogger');

router.get('/personnel',
  authenticate, authorize('ADMIN'),
  async (req, res) => {
    try {
      const users = await User.find({
        isActive: true,
        role: { $in: ['POLICE', 'FORENSIC'] }
      }).select('name role department badgeNumber');

      res.json({ users });
    } catch {
      res.status(500).json({ error: 'Unable to load personnel' });
    }
  }
);

router.patch('/cases/:id',
  authenticate, authorize('ADMIN', 'POLICE'),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: 'Invalid case ID' });
      }

      const record = await Case.findById(req.params.id);

      if (!record || !canAccessCase(req.user, record)) {
        return res.status(404).json({ error: 'Case not found' });
      }

      const { status, assignedOfficer, assignedForensic, submit } = req.body;
      const changes = {};

      if (assignedOfficer !== undefined || assignedForensic !== undefined) {
        if (req.user.role !== 'ADMIN') {
          return res.status(403).json({ error: 'Administrator required' });
        }

        for (const [field, value, role] of [
          ['assignedOfficer', assignedOfficer, 'POLICE'],
          ['assignedForensic', assignedForensic, 'FORENSIC']
        ]) {
          if (value === undefined) continue;

          if (!mongoose.isValidObjectId(value)) {
            return res.status(400).json({ error: 'Invalid personnel ID' });
          }

          const person = await User.findOne({
            _id: value, role, isActive: true
          });

          if (!person) {
            return res.status(400).json({ error: 'Invalid personnel assignment' });
          }

          changes[field] = person._id;
        }
      }

      if (status !== undefined) {
        const allowed = req.user.role === 'ADMIN'
          ? ['OPEN', 'UNDER_INVESTIGATION', 'CLOSED', 'ARCHIVED']
          : ['OPEN', 'UNDER_INVESTIGATION'];

        if (!allowed.includes(status)) {
          return res.status(400).json({ error: 'Invalid status transition' });
        }

        changes.status = status;
      }

      if (submit === true) {
        const analyst = await User.findOne({
          _id: changes.assignedForensic || record.assignedForensic,
          role: 'FORENSIC',
          isActive: true
        });

        if (!analyst) {
          return res.status(400).json({
            error: 'Assign an active forensic analyst first'
          });
        }

        const count = await Evidence.countDocuments({
          caseId: record._id,
          isDeleted: false
        });

        if (!count) {
          return res.status(400).json({
            error: 'Upload evidence before submitting for examination'
          });
        }

        changes.status = 'UNDER_INVESTIGATION';
      }

      if (!Object.keys(changes).length) {
        return res.status(400).json({ error: 'No changes supplied' });
      }

      const updated = await Case.findByIdAndUpdate(
        record._id,
        { $set: changes },
        { new: true, runValidators: true }
      );

      await createAuditLog({
        action: 'CASE_UPDATE',
        performedBy: req.user._id,
        performedByEmail: req.user.email,
        performedByRole: req.user.role,
        targetResource: 'CASE',
        targetId: record._id,
        details: { changes, submittedForExamination: submit === true },
        severity: 'MEDIUM',
        ipAddress: req.ip
      });

      res.json({ case: updated, submitted: submit === true });
    } catch {
      res.status(500).json({ error: 'Unable to update investigation' });
    }
  }
);

module.exports = router;
