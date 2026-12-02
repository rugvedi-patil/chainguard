const express = require('express');
const router = express.Router();
const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));
const { authenticate, authorize } = require('../middleware/auth');

router.get('/',
  authenticate,
  authorize('ADMIN', 'AUDITOR'),
  async (req, res) => {
    try {
      const evidence = await Evidence.find({
        isDeleted: false,
        verificationStatus: {
          $in: ['TAMPERED', 'FAILED']
        }
      })
      .select('evidenceId originalName caseId verificationStatus updatedAt')
      .populate('caseId', 'title caseNumber')
      .sort({ updatedAt: -1 })
      .limit(100);

      res.json({ evidence });
    } catch {
      res.status(500).json({
        error: 'Unable to load integrity exceptions'
      });
    }
  }
);

module.exports = router;
