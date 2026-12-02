const crypto = require('crypto');
const { getAddress, verifyMessage } = require('ethers');

function normalizeAddress(address) {
  return getAddress(address).toLowerCase();
}

function createChallenge(address, origin) {
  const walletAddress = normalizeAddress(address);
  const nonce = crypto.randomBytes(32).toString('hex');
  const issuedAt = new Date();
  const expiresAt = new Date(
    issuedAt.getTime() + 5 * 60 * 1000
  );

  const message = [
    'ChainGuard authentication',
    `Application: ${origin}`,
    `Wallet: ${walletAddress}`,
    `Nonce: ${nonce}`,
    `Issued at: ${issuedAt.toISOString()}`,
    `Expires at: ${expiresAt.toISOString()}`,
    'Sign in only. No blockchain transaction is authorized.'
  ].join('\n');

  return {
    walletAddress,
    nonce,
    message,
    expiresAt
  };
}

function verifyChallenge(challenge, signature, address) {
  try {
    if (!challenge ||
        new Date(challenge.expiresAt).getTime() <= Date.now()) {
      return false;
    }

    const expected = normalizeAddress(address);

    if (challenge.walletAddress !== expected) {
      return false;
    }

    const recovered = normalizeAddress(
      verifyMessage(challenge.message, signature)
    );

    return recovered === expected;
  } catch {
    return false;
  }
}

module.exports = {
  normalizeAddress,
  createChallenge,
  verifyChallenge
};
