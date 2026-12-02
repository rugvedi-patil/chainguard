const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

process.env.EVIDENCE_ENCRYPTION_KEY =
  crypto.randomBytes(32).toString('hex');

const {
  encryptEvidence,
  decryptEvidence
} = require('../utils/encryption');

const data = Buffer.from('Synthetic forensic evidence');
const id = 'EVD-TEST-001';

test('Encryption and decryption round trip', () => {
  assert.deepEqual(
    decryptEvidence(encryptEvidence(data, id), id),
    data
  );
});

test('Plaintext is not exposed in ciphertext', () => {
  assert.equal(
    encryptEvidence(data, id).includes(data),
    false
  );
});

test('Repeated encryption produces different ciphertext', () => {
  assert.notDeepEqual(
    encryptEvidence(data, id),
    encryptEvidence(data, id)
  );
});

test('Modified ciphertext is rejected', () => {
  const encrypted = encryptEvidence(data, id);
  encrypted[encrypted.length - 1] ^= 1;

  assert.throws(() => decryptEvidence(encrypted, id));
});

test('Modified authentication tag is rejected', () => {
  const encrypted = encryptEvidence(data, id);
  encrypted[16] ^= 1;

  assert.throws(() => decryptEvidence(encrypted, id));
});

test('Incorrect evidence identifier is rejected', () => {
  const encrypted = encryptEvidence(data, id);

  assert.throws(() =>
    decryptEvidence(encrypted, 'EVD-WRONG')
  );
});

test('Incorrect encryption key is rejected', () => {
  const encrypted = encryptEvidence(data, id);
  const original = process.env.EVIDENCE_ENCRYPTION_KEY;

  try {
    process.env.EVIDENCE_ENCRYPTION_KEY =
      crypto.randomBytes(32).toString('hex');

    assert.throws(() => decryptEvidence(encrypted, id));
  } finally {
    process.env.EVIDENCE_ENCRYPTION_KEY = original;
  }
});

test('Invalid encrypted format is rejected', () => {
  assert.throws(() => decryptEvidence(data, id));
});
