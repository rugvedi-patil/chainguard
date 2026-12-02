const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  auditLog: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AuditLog',
    required: true,
    unique: true
  },
  caseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case',
    default: null
  },
  evidenceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Evidence',
    default: null
  },
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: [
      'SUSPICIOUS_ACTIVITY',
      'UNAUTHORIZED_ACCESS',
      'INTEGRITY_VIOLATION',
      'CUSTODY_VIOLATION',
      'POLICY_VIOLATION',
      'OTHER'
    ]
  },
  severity: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    required: true
  },
  observations: {
    type: String,
    required: true,
    minlength: 10,
    maxlength: 4000
  },
  status: {
    type: String,
    enum: ['OPEN', 'INVESTIGATING', 'RESOLVED'],
    default: 'OPEN'
  },
  history: [{
    status: String,
    notes: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }]
}, { timestamps: true });

incidentSchema.index({ status: 1, severity: 1 });

module.exports = mongoose.model('Incident', incidentSchema);
