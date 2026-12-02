const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  walletAddress: {
    type: String,
    required: true
  },
  nonce: {
    type: String,
    required: true,
    unique: true
  },
  message: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, { timestamps: true });

schema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

module.exports = mongoose.model(
  'WalletChallenge', schema
);
