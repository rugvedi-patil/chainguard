const mongoose = require('mongoose');
const DemoSession = require('../models/DemoSession');

let running = false;

async function cleanupWorkspaces() {
  if (process.env.DEMO_MODE !== 'true' || running) return;
  if (mongoose.connection.name !== 'chainguard_demo') return;

  running = true;

  try {
    const expired = await DemoSession.find({
      expiresAt: {
        $lt: new Date(Date.now() - 10 * 60 * 1000)
      }
    }).limit(20);

    for (const session of expired) {
      if (!/^cg_demo_[a-f0-9]{24,32}$/.test(session.databaseName)) {
        continue;
      }

      if (Buffer.byteLength(session.databaseName, 'utf8') > 38) {
        console.warn('Legacy workspace requires manual cleanup');
        continue;
      }

      const connection = mongoose.connection.useDb(
        session.databaseName,
        { useCache: true }
      );

      await connection.dropDatabase();
      await mongoose.connection.removeDb(session.databaseName);
      await DemoSession.deleteOne({ _id: session._id });
    }
  } catch (err) {
    console.error('Workspace cleanup error:', {
      name: err.name,
      code: err.code,
      codeName: err.codeName,
      message: err.message
    });
  } finally {
    running = false;
  }
}

module.exports = { cleanupWorkspaces };
