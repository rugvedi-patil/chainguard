const mongoose = require('mongoose');

const evidenceSchema = new mongoose.Schema({
  evidenceId: {
    type: String,
    required: true,
    unique: true
  },
  caseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case',
    required: true
  },
  fileName: {
    type: String,
    required: true,
    trim: true
  },
  originalName: {
    type: String,
    required: true
  },
  fileType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  fileHash: {
    type: String,
    required: true,
    unique: true
  },
  encryptionVersion: {
    type: String,
    enum: ['LEGACY', 'CGV2'],
    default: 'LEGACY'
  },
  ipfsCID: {
    type: String,
    required: true
  },
  ipfsUrl: {
    type: String
  },
  blockchainTx: {
    type: String
  },
  blockchainBlock: {
    type: Number
  },
  blockchainTimestamp: {
    type: Number
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  walletAddress: {
    type: String,
    lowercase: true
  },
  description: {
    type: String,
    trim: true
  },
  evidenceType: {
    type: String,
    enum: ['PHOTO', 'VIDEO', 'DOCUMENT', 'AUDIO', 'FORENSIC_REPORT', 'OTHER'],
    default: 'OTHER'
  },
  verificationStatus: {
    type: String,
    enum: ['PENDING', 'VERIFIED', 'TAMPERED', 'FAILED'],
    default: 'PENDING'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  verificationNotes: String,
  chainOfCustody: [{
    action: {
      type: String,
      enum: ['UPLOADED', 'ACCESSED', 'VERIFIED', 'TRANSFERRED', 'FLAGGED']
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    walletAddress: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    notes: String,
    txHash: String
  }],
  tags: [String],
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Evidence', evidenceSchema);
