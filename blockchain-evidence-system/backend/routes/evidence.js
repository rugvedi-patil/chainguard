const express = require('express');
const router = express.Router();
const multer = require('multer');
const crypto = require('crypto');
const { encryptEvidence, decryptEvidence } =
  require('../utils/encryption');
const { randomUUID: uuidv4 } = require('node:crypto');

const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));
const {
  retrieveEvidence,
  compareIntegrity
} = require('../utils/evidenceIntegrity');

const Case = require('../utils/workspaceModel')(require('../models/Case'));
const { canAccessCase, requireCaseAccess } =
  require('../middleware/caseAccess');

const { authenticate, authorize } = require('../middleware/auth');
const { uploadToIPFS } = require('../utils/ipfs');
const { storeEvidenceOnChain, getEvidenceFromChain } = require('../utils/blockchain');
const { createAuditLog } = require('../utils/auditLogger');

/* =========================
   MULTER CONFIG
========================= */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

/* =========================
   UPLOAD EVIDENCE
========================= */
const blockchainOperationLimiter = require('express-rate-limit')({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Blockchain operation limit reached. Try again later.' }
});

router.post('/upload', authenticate, authorize('ADMIN', 'POLICE'), blockchainOperationLimiter, upload.single('file'), async (req, res) => {
  try {
    const { caseId, description, evidenceType } = req.body;

    if (!req.file)
      return res.status(400).json({ error: 'No file uploaded' });

    if (!caseId)
      return res.status(400).json({ error: 'caseId is required' });

    // Verify case exists
    const caseDoc = await Case.findById(caseId);
    if (!caseDoc)
      return res.status(404).json({ error: 'Case not found' });

    // Police restriction
    if (!canAccessCase(req.user, caseDoc)) {
      return res.status(403).json({ error: 'You can only upload evidence to your own cases' });
    }

    // 1. Hash file
    const fileHash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');

    // 2. Check duplicate
    const existing = await Evidence.findOne({ fileHash, caseId, isDeleted: false });
    if (existing) {
      return res.status(409).json({ error: 'Duplicate evidence: file already exists' });
    }

    // Encrypt evidence before external storage
    const evidenceId = `EVD-${uuidv4()}`;
    const encrypted = encryptEvidence(req.file.buffer, evidenceId);

    let ipfsResult;

    try {
      ipfsResult = await uploadToIPFS(
        encrypted,
        `${evidenceId}.enc`,
        { mimetype: 'application/octet-stream' }
      );
    } catch {
      return res.status(502).json({
        error: 'Evidence storage unavailable'
      });
    }

    // 4. Store on blockchain
    let blockchainResult = null;
    try {
      blockchainResult = await storeEvidenceOnChain(evidenceId, fileHash, ipfsResult.cid, caseId);
    } catch (bcErr) {

      console.warn('Blockchain registration failed');

      return res.status(502).json({
        error: 'Blockchain registration unavailable. Please retry.'
      });

    }


    if (!blockchainResult?.txHash) {
      return res.status(502).json({
        error: 'Blockchain confirmation unavailable'
      });
    }

    // 5. Save to MongoDB

    const evidence = new Evidence({
      evidenceId,
      caseId,
      fileName: `${Date.now()}-${req.file.originalname}`,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      fileHash,
      ipfsCID: ipfsResult.cid,
      ipfsUrl: ipfsResult.url,
      encryptionVersion: 'CGV2',
      blockchainTx: blockchainResult?.txHash,
      blockchainBlock: blockchainResult?.blockNumber,
      blockchainTimestamp: blockchainResult?.timestamp,
      uploadedBy: req.user._id,
      walletAddress: req.user.walletAddress,
      description,
      evidenceType: evidenceType || 'OTHER',
      verificationStatus: 'PENDING',
      chainOfCustody: [{
        action: 'UPLOADED',
        performedBy: req.user._id,
        walletAddress: req.user.walletAddress,
        notes: 'Initial upload',
        txHash: blockchainResult?.txHash
      }]
    });

    await evidence.save();

    // Update case evidence count
    await Case.findByIdAndUpdate(caseId, { $inc: { evidenceCount: 1 } });

    // Audit log
    await createAuditLog({
      action: 'EVIDENCE_UPLOAD',
      performedBy: req.user._id,
      performedByEmail: req.user.email,
      performedByRole: req.user.role,
      walletAddress: req.user.walletAddress,
      targetResource: 'EVIDENCE',
      targetId: evidence._id,
      details: {
        evidenceId,
        fileName: req.file.originalname,
        fileHash,
        ipfsCID: ipfsResult.cid,
        blockchainTx: blockchainResult?.txHash,
        caseId
      },
      blockchainTx: blockchainResult?.txHash,
      ipAddress: req.ip,
      severity: 'HIGH'
    });

    res.status(201).json({ evidence, blockchainTx: blockchainResult?.txHash });

  } catch (err) {
    console.error('Evidence upload error:', err.message, err.stack);
    res.status(500).json({ error: 'Unable to complete evidence operation' });
  }
});

/* =========================
   GET EVIDENCE BY CASE
========================= */
router.get('/case/:caseId', authenticate,
  authorize('ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'),
  requireCaseAccess, async (req, res) => {
  try {
    const evidence = await Evidence.find({ caseId: req.params.caseId, isDeleted: false })
      .populate('uploadedBy', 'name email walletAddress')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ evidence });
  } catch (err) {
    res.status(500).json({ error: 'Unable to complete evidence operation' });
  }
});

/* =========================
   VERIFY EVIDENCE
========================= */
router.post('/verify/:id', authenticate, authorize('ADMIN', 'FORENSIC'), blockchainOperationLimiter, async (req, res) => {
  try {
    const evidence = await Evidence.findById(req.params.id);
    if (!evidence || evidence.isDeleted ||
        !canAccessCase(req.user, await Case.findById(evidence.caseId?._id || evidence.caseId))) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    let blockchainData = null;
    let integrityCheck = 'FAILED';

    try {
      blockchainData = await getEvidenceFromChain(evidence.evidenceId);
      if (blockchainData && blockchainData.exists) {
        const plaintext = await retrieveEvidence(evidence);
        integrityCheck = compareIntegrity(
          plaintext, evidence, blockchainData
        );
      }
    } catch (bcErr) {
      console.warn('Blockchain verify error:', bcErr.message);
      integrityCheck = 'FAILED';
    }

    const prevStatus = evidence.verificationStatus;
    evidence.verificationStatus = integrityCheck;
    evidence.verifiedBy = req.user._id;
    evidence.verifiedAt = new Date();
    evidence.verificationNotes = req.body.notes || `Integrity check: ${integrityCheck}`;

    evidence.chainOfCustody.push({
      action: 'VERIFIED',
      performedBy: req.user._id,
      walletAddress: req.user.walletAddress,
      notes: `Status changed from ${prevStatus} to ${integrityCheck}`,
      timestamp: new Date()
    });

    await evidence.save();

    await createAuditLog({
      action: 'EVIDENCE_VERIFY',
      performedBy: req.user._id,
      performedByEmail: req.user.email,
      performedByRole: req.user.role,
      targetResource: 'EVIDENCE',
      targetId: evidence._id,
      details: { integrityCheck, blockchainData },
      severity: integrityCheck === 'TAMPERED' ? 'CRITICAL' : 'HIGH'
    });

    res.json({ evidence, integrityCheck, blockchainData });

  } catch (err) {
    res.status(500).json({ error: 'Unable to complete evidence operation' });
  }
});

/* =========================
   GET SINGLE EVIDENCE
========================= */

router.get('/:id/download',
  authenticate,
  authorize('ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'),
  async (req, res) => {
    try {
      const evidence = await Evidence.findById(req.params.id);

      if (!evidence || evidence.isDeleted ||
          !canAccessCase(req.user,
            await Case.findById(evidence.caseId))) {
        return res.status(404).json({
          error: 'Evidence not found'
        });
      }

      const plaintext = await retrieveEvidence(evidence);
      const chain = await getEvidenceFromChain(evidence.evidenceId);

      if (compareIntegrity(plaintext, evidence, chain) !== 'VERIFIED') {
        return res.status(409).json({
          error: 'Evidence integrity could not be confirmed'
        });
      }

      const result = await Evidence.updateOne(
        { _id: evidence._id, isDeleted: false },
        {
          $push: {
            chainOfCustody: {
              action: 'ACCESSED',
              performedBy: req.user._id,
              timestamp: new Date(),
              notes: 'Authorized integrity-checked download'
            }
          }
        }
      );

      if (!result.matchedCount) {
        return res.status(404).json({
          error: 'Evidence not found'
        });
      }

      res.set({
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/octet-stream'
      });

      res.attachment(evidence.originalName || 'evidence.bin');
      res.set({
        'Content-Type': 'application/octet-stream',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'X-Content-Type-Options': 'nosniff'
      });

      return res.send(plaintext);
    } catch {
      return res.status(502).json({
        error: 'Evidence retrieval unavailable'
      });
    }
  }
);

router.get('/:id', authenticate, authorize('ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'), async (req, res) => {
  try {
    const evidence = await Evidence.findById(req.params.id)
      .populate('uploadedBy', 'name email walletAddress role')
      .populate('verifiedBy', 'name email')
      .populate('caseId', 'caseNumber title')
      .populate('chainOfCustody.performedBy', 'name email');

    if (!evidence || evidence.isDeleted ||
        !canAccessCase(req.user, await Case.findById(evidence.caseId?._id || evidence.caseId))) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    await createAuditLog({
      action: 'EVIDENCE_ACCESS',
      performedBy: req.user._id,
      performedByEmail: req.user.email,
      performedByRole: req.user.role,
      targetResource: 'EVIDENCE',
      targetId: evidence._id,
      severity: 'LOW'
    });

    res.json({ evidence });
  } catch (err) {
    res.status(500).json({ error: 'Unable to complete evidence operation' });
  }
});

module.exports = router;
