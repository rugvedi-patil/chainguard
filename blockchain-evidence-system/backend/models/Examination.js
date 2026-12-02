const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  evidence: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Evidence',
    required: true,
    index: true
  },
  caseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case',
    required: true
  },
  examiner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  findings: {
    type: String,
    required: true,
    maxlength: 4000
  },
  integrityStatus: {
    type: String,
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Examination', schema);
