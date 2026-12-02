const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Wallet } = require('ethers');

const {
  createChallenge,
  verifyChallenge
} = require('../utils/walletAuth');

const wallet = Wallet.createRandom();
const attacker = Wallet.createRandom();
const origin = 'https://example.com';

test('Genuine wallet signature accepted', async () => {
  const c = createChallenge(wallet.address, origin);
  const signature = await wallet.signMessage(c.message);

  assert.equal(
    verifyChallenge(c, signature, wallet.address),
    true
  );
});

test('Different wallet signature rejected', async () => {
  const c = createChallenge(wallet.address, origin);
  const signature = await attacker.signMessage(c.message);

  assert.equal(
    verifyChallenge(c, signature, wallet.address),
    false
  );
});

test('Expired challenge rejected', async () => {
  const c = createChallenge(wallet.address, origin);
  const signature = await wallet.signMessage(c.message);

  c.expiresAt = new Date(Date.now() - 1000);

  assert.equal(
    verifyChallenge(c, signature, wallet.address),
    false
  );
});

test('Modified challenge rejected', async () => {
  const c = createChallenge(wallet.address, origin);
  const signature = await wallet.signMessage(c.message);

  c.message += '\nModified';

  assert.equal(
    verifyChallenge(c, signature, wallet.address),
    false
  );
});

test('Every challenge has a unique nonce', () => {
  const a = createChallenge(wallet.address, origin);
  const b = createChallenge(wallet.address, origin);

  assert.notEqual(a.nonce, b.nonce);
  assert.notEqual(a.message, b.message);
});

test('Previous signature fails on a new challenge', async () => {
  const a = createChallenge(wallet.address, origin);
  const b = createChallenge(wallet.address, origin);
  const signature = await wallet.signMessage(a.message);

  assert.equal(
    verifyChallenge(b, signature, wallet.address),
    false
  );
});

test('Malformed signature rejected', () => {
  const c = createChallenge(wallet.address, origin);

  assert.equal(
    verifyChallenge(c, 'invalid', wallet.address),
    false
  );
});

test('Invalid wallet address rejected', () => {
  assert.throws(() =>
    createChallenge('invalid-address', origin)
  );
});
