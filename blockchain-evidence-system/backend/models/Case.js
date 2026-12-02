const mongoose = require('mongoose');

const caseSchema = new mongoose.Schema({
  caseNumber: {
    type: String,
    unique: true,
    trim: true
    // NOT required here — generated in pre('validate') hook below
  },
  title: {
    type: String,
    required: [true, 'Case title is required'],
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  incidentDate: {
    type: Date,
    required: true
  },
  location: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['OPEN', 'UNDER_INVESTIGATION', 'CLOSED', 'ARCHIVED'],
    default: 'OPEN'
  },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    default: 'MEDIUM'
  },
  category: {
    type: String,
    enum: ['HOMICIDE', 'ROBBERY', 'FRAUD', 'CYBERCRIME', 'ASSAULT', 'DRUG', 'OTHER'],
    default: 'OTHER'
  },
  assignedOfficer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assignedForensic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  evidenceCount: {
    type: Number,
    default: 0
  },
  tags: [String],
  closedAt: Date,
  closedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Generate caseNumber in pre('validate') so it exists before Mongoose validates
// Uses timestamp + random suffix to avoid race condition duplicates
caseSchema.pre('validate', async function (next) {
  if (this.isNew && !this.caseNumber) {
    const year = new Date().getFullYear();
    // Random 3-char suffix prevents collisions on concurrent creates
    const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
    const count = await mongoose.model('Case').countDocuments();
    this.caseNumber = `CASE-${year}-${String(count + 1).padStart(5, '0')}-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('Case', caseSchema);
