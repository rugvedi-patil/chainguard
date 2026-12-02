const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    enum: [
      'USER_REGISTER', 'USER_LOGIN', 'WALLET_LOGIN', 'USER_LOGOUT',
      'CASE_CREATE', 'CASE_UPDATE', 'CASE_VIEW', 'CASE_CLOSE',
      'EVIDENCE_UPLOAD', 'EVIDENCE_VIEW', 'EVIDENCE_VERIFY', 'EVIDENCE_EXAMINATION', 'EVIDENCE_ACCESS',
      'ROLE_ASSIGN', 'USER_CREATE', 'USER_DEACTIVATE',
      'BLOCKCHAIN_STORE', 'BLOCKCHAIN_VERIFY',
      'ADMIN_ACTION', 'INTEGRITY_CHECK',
      'INCIDENT_REPORTED', 'INCIDENT_UPDATED'
    ]
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  performedByEmail: String,
  performedByRole: String,
  walletAddress: String,
  targetResource: {
    type: String,
    enum: ['USER', 'CASE', 'EVIDENCE', 'BLOCKCHAIN', 'SYSTEM']
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId
  },
  details: {
    type: mongoose.Schema.Types.Mixed
  },
  ipAddress: String,
  userAgent: String,
  status: {
    type: String,
    enum: ['SUCCESS', 'FAILED', 'WARNING'],
    default: 'SUCCESS'
  },
  blockchainTx: String,
  severity: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    default: 'LOW'
  }
}, {
  timestamps: true
});

// Index for fast queries
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ performedBy: 1 });
auditLogSchema.index({ action: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
