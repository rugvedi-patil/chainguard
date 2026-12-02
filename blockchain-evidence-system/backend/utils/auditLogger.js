const AuditLog = require('../utils/workspaceModel')(require('../models/AuditLog'));

const createAuditLog = async ({
  action,
  performedBy,
  performedByEmail,
  performedByRole,
  walletAddress,
  targetResource,
  targetId,
  details,
  ipAddress,
  userAgent,
  status = 'SUCCESS',
  blockchainTx,
  severity = 'LOW'
}) => {
  try {
    const log = new AuditLog({
      action,
      performedBy,
      performedByEmail,
      performedByRole,
      walletAddress,
      targetResource,
      targetId,
      details,
      ipAddress,
      userAgent,
      status,
      blockchainTx,
      severity
    });
    await log.save();
    return log;
  } catch (err) {
    // Never let audit log failures break core functionality
    console.error('Audit log error:', err.message);
    return null;
  }
};

module.exports = { createAuditLog };
