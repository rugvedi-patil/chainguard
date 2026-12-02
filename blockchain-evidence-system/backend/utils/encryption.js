const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const MAGIC = Buffer.from('CGV2');

function getKey() {
  const value = process.env.EVIDENCE_ENCRYPTION_KEY;

  if (!value || !/^[a-fA-F0-9]{64}$/.test(value)) {
    throw new Error('Invalid evidence encryption key');
  }

  return Buffer.from(value, 'hex');
}

function encryptEvidence(buffer, evidenceId) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv, { authTagLength: 16 });

  cipher.setAAD(Buffer.from(evidenceId, 'utf8'));

  const encrypted = Buffer.concat([
    cipher.update(buffer),
    cipher.final()
  ]);

  return Buffer.concat([
    MAGIC,
    iv,
    cipher.getAuthTag(),
    encrypted
  ]);
}

function decryptEvidence(buffer, evidenceId) {
  if (buffer.length < 32 ||
      !buffer.subarray(0, 4).equals(MAGIC)) {
    throw new Error('Invalid encrypted evidence format');
  }

  const decipher = crypto.createDecipheriv(
    ALGORITHM, getKey(), buffer.subarray(4, 16),
    { authTagLength: 16 }
  );

  decipher.setAAD(Buffer.from(evidenceId, 'utf8'));
  decipher.setAuthTag(buffer.subarray(16, 32));

  return Buffer.concat([
    decipher.update(buffer.subarray(32)),
    decipher.final()
  ]);
}

module.exports = { encryptEvidence, decryptEvidence };
