const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));
const Case = require('../utils/workspaceModel')(require('../models/Case'));
const Examination = require('../utils/workspaceModel')(require('../models/Examination'));

const { authenticate, authorize } = require('../middleware/auth');
const { canAccessCase } = require('../middleware/caseAccess');
const { createAuditLog } = require('../utils/auditLogger');

async function loadEvidence(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid evidence ID' });
    }

    const evidence = await Evidence.findOne({
      _id: req.params.id,
      isDeleted: false
    });

    const record = evidence
      ? await Case.findById(evidence.caseId)
      : null;

    if (!record || !canAccessCase(req.user, record)) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    req.evidence = evidence;
    next();
  } catch {
    res.status(500).json({ error: 'Unable to load evidence' });
  }
}

router.get('/:id',
  authenticate,
  authorize('ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'),
  loadEvidence,
  async (req, res) => {
    try {
      const examinations = await Examination.find({
        evidence: req.evidence._id
      }).populate('examiner', 'name role')
        .sort({ createdAt: -1 })
        .limit(100);

      const evidence = await Evidence.findById(req.evidence._id)
        .populate('chainOfCustody.performedBy', 'name role');

      res.json({
        examinations,
        custody: evidence.chainOfCustody || []
      });
    } catch {
      res.status(500).json({ error: 'Unable to load examination history' });
    }
  }
);

router.post('/:id',
  authenticate,
  authorize('ADMIN', 'FORENSIC'),
  loadEvidence,
  async (req, res) => {
    try {
      const findings = req.body.findings;

      if (typeof findings !== 'string' ||
          findings.trim().length < 10 ||
          findings.length > 4000) {
        return res.status(400).json({
          error: 'Enter findings between 10 and 4000 characters'
        });
      }

      if (!['VERIFIED', 'TAMPERED', 'FAILED'].includes(
        req.evidence.verificationStatus
      )) {
        return res.status(409).json({
          error: 'Perform evidence verification first'
        });
      }

      const examination = await Examination.create({
        evidence: req.evidence._id,
        caseId: req.evidence.caseId,
        examiner: req.user._id,
        findings: findings.trim(),
        integrityStatus: req.evidence.verificationStatus
      });

      await createAuditLog({
        action: 'EVIDENCE_EXAMINATION',
        performedBy: req.user._id,
        performedByEmail: req.user.email,
        performedByRole: req.user.role,
        targetResource: 'EVIDENCE',
        targetId: req.evidence._id,
        details: {
          examinationId: examination._id,
          integrityStatus: examination.integrityStatus
        },
        severity: 'MEDIUM',
        ipAddress: req.ip
      });

      res.status(201).json({ examination });
    } catch {
      res.status(500).json({ error: 'Unable to record examination' });
    }
  }
);

module.exports = router;
