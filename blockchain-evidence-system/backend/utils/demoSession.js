const crypto = require('node:crypto');

function hashToken(token) {
  return crypto.createHash('sha256')
    .update(token)
    .digest('hex');
}

function createSessionCredentials() {
  const token = crypto.randomBytes(32).toString('hex');

  return {
    token,
    tokenHash: hashToken(token),
    databaseName: 'cg_demo_' +
      crypto.randomBytes(12).toString('hex'),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000)
  };
}

function validToken(token) {
  return typeof token === 'string' &&
    /^[a-f0-9]{64}$/.test(token);
}

module.exports = {
  hashToken,
  createSessionCredentials,
  validToken
};
