const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  calculateHash,
  compareIntegrity
} = require('../utils/evidenceIntegrity');

const data = Buffer.from('Synthetic forensic evidence');

const evidence = {
  fileHash: calculateHash(data),
  ipfsCID: 'synthetic-test-cid',
  caseId: 'synthetic-case'
};

const chain = {
  ...evidence,
  exists: true
};

test('Original evidence passes verification', () => {
  assert.equal(
    compareIntegrity(data, evidence, chain),
    'VERIFIED'
  );
});

test('Modified evidence is detected', () => {
  assert.equal(
    compareIntegrity(Buffer.from('Modified'), evidence, chain),
    'TAMPERED'
  );
});

test('Modified database hash is detected', () => {
  assert.equal(
    compareIntegrity(data, {
      ...evidence, fileHash: 'incorrect'
    }, chain),
    'TAMPERED'
  );
});

test('Modified blockchain hash is detected', () => {
  assert.equal(
    compareIntegrity(data, evidence, {
      ...chain, fileHash: 'incorrect'
    }),
    'TAMPERED'
  );
});

test('Missing blockchain record fails verification', () => {
  assert.equal(
    compareIntegrity(data, evidence, null),
    'FAILED'
  );
});

test('CID substitution is detected', () => {
  assert.equal(
    compareIntegrity(data, evidence, {
      ...chain, ipfsCID: 'different-cid'
    }),
    'TAMPERED'
  );
});

test('Case identifier substitution is detected', () => {
  assert.equal(
    compareIntegrity(data, evidence, {
      ...chain, caseId: 'different-case'
    }),
    'TAMPERED'
  );
});

test('Nonexistent blockchain evidence fails verification', () => {
  assert.equal(
    compareIntegrity(data, evidence, {
      ...chain, exists: false
    }),
    'FAILED'
  );
});
