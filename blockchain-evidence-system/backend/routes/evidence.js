const express = require('express');
const router = express.Router();
const multer = require('multer');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const Evidence = require('../models/Evidence');
const Case = require('../models/Case');

const { authenticate, authorize } = require('../middleware/auth');
const { uploadToIPFS } = require('../utils/ipfs');
const { storeEvidenceOnChain, getEvidenceFromChain } = require('../utils/blockchain');
const { createAuditLog } = require('../utils/auditLogger');

/* =========================
   MULTER CONFIG
========================= */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

/* =========================
   UPLOAD EVIDENCE
========================= */
router.post('/upload', authenticate, authorize('ADMIN', 'POLICE'), upload.single('file'), async (req, res) => {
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
    if (req.user.role === 'POLICE' && caseDoc.assignedOfficer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only upload evidence to your own cases' });
    }

    // 1. Hash file
    const fileHash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');

    // 2. Check duplicate
    const existing = await Evidence.findOne({ fileHash });
    if (existing) {
      return res.status(409).json({ error: 'Duplicate evidence: file already exists', existingId: existing._id });
    }

    // 3. Upload to IPFS
    let ipfsResult;
    try {
      ipfsResult = await uploadToIPFS(req.file.buffer, req.file.originalname, {
        mimetype: req.file.mimetype,
        caseId,
        uploadedBy: req.user.email
      });
    } catch (ipfsErr) {
      console.error('IPFS error:', ipfsErr.message);
      return res.status(500).json({ error: `IPFS upload failed: ${ipfsErr.message}` });
    }

    const evidenceId = `EVD-${uuidv4()}`;

    // 4. Store on blockchain
    let blockchainResult = null;
    try {
      blockchainResult = await storeEvidenceOnChain(evidenceId, fileHash, ipfsResult.cid, caseId);
    } catch (bcErr) {
      console.warn('Blockchain store failed (non-fatal):', bcErr.message);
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
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   GET EVIDENCE BY CASE
========================= */
router.get('/case/:caseId', authenticate, authorize('ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'), async (req, res) => {
  try {
    const evidence = await Evidence.find({ caseId: req.params.caseId, isDeleted: false })
      .populate('uploadedBy', 'name email walletAddress')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ evidence });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   VERIFY EVIDENCE
========================= */
router.post('/verify/:id', authenticate, authorize('ADMIN', 'FORENSIC'), async (req, res) => {
  try {
    const evidence = await Evidence.findById(req.params.id);
    if (!evidence) return res.status(404).json({ error: 'Evidence not found' });

    let blockchainData = null;
    let integrityCheck = 'FAILED';

    try {
      blockchainData = await getEvidenceFromChain(evidence.evidenceId);
      if (blockchainData && blockchainData.exists) {
        integrityCheck = blockchainData.fileHash === evidence.fileHash ? 'VERIFIED' : 'TAMPERED';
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
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   GET SINGLE EVIDENCE
========================= */
router.get('/:id', authenticate, authorize('ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'), async (req, res) => {
  try {
    const evidence = await Evidence.findById(req.params.id)
      .populate('uploadedBy', 'name email walletAddress role')
      .populate('verifiedBy', 'name email')
      .populate('caseId', 'caseNumber title')
      .populate('chainOfCustody.performedBy', 'name email');

    if (!evidence || evidence.isDeleted) {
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
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
