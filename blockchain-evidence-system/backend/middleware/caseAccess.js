const mongoose = require('mongoose');
const Case = require('../utils/workspaceModel')(require('../models/Case'));

function sameId(a, b) {
  return !!a && !!b &&
    String(a._id || a) === String(b._id || b);
}

function canAccessCase(user, caseDoc) {
  if (!user || !caseDoc || !user.isActive) return false;

  switch (user.role) {
    case 'ADMIN':
    case 'AUDITOR':
      return true;

    case 'POLICE':
      return sameId(caseDoc.assignedOfficer, user._id);

    case 'FORENSIC':
      return sameId(caseDoc.assignedForensic, user._id);

    default:
      return false;
  }
}

async function requireCaseAccess(req, res, next) {
  try {
    const caseId = req.params.caseId || req.params.id;

    if (!mongoose.isValidObjectId(caseId)) {
      return res.status(400).json({
        error: 'Invalid case identifier'
      });
    }

    const caseDoc = await Case.findById(caseId);

    if (!caseDoc || !canAccessCase(req.user, caseDoc)) {
      return res.status(404).json({
        error: 'Case not found'
      });
    }

    req.caseDoc = caseDoc;
    next();
  } catch {
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}

module.exports = {
  canAccessCase,
  requireCaseAccess
};
