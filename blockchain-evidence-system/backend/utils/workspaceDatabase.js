const mongoose = require('mongoose');

const modelNames = [
  'User',
  'Case',
  'Evidence',
  'AuditLog',
  'Incident',
  'Examination',
  'WalletChallenge'
];

function getWorkspaceDatabase(name) {
  if (!/^cg_demo_[a-f0-9]{24,32}$/.test(name)) {
    throw new Error('Invalid workspace database');
  }

  if (mongoose.connection.name !== 'chainguard_demo') {
    throw new Error('Demo database isolation required');
  }

  const connection = mongoose.connection.useDb(name, {
    useCache: true
  });

  for (const name of modelNames) {
    const original = require(`../models/${name}`);

    if (!connection.models[name]) {
      connection.model(name, original.schema);
    }
  }

  return connection;
}

module.exports = { getWorkspaceDatabase };
