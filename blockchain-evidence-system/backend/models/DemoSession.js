const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  tokenHash: {
    type: String,
    required: true,
    unique: true,
    select: false
  },
  databaseName: {
    type: String,
    required: true,
    unique: true
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['INITIALIZING', 'READY', 'FAILED', 'EXPIRED'],
    default: 'INITIALIZING'
  }
}, { timestamps: true });

module.exports = mongoose.model('DemoSession', schema);
