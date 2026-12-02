const { AsyncLocalStorage } = require('node:async_hooks');

const storage = new AsyncLocalStorage();

function runWithDatabase(connection, callback) {
  return storage.run({ connection }, callback);
}

function getDatabase() {
  return storage.getStore()?.connection || null;
}

module.exports = { runWithDatabase, getDatabase };
