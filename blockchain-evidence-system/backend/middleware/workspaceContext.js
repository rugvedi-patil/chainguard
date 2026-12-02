const DemoSession = require('../models/DemoSession');

const {
  validToken,
  hashToken
} = require('../utils/demoSession');

const {
  getWorkspaceDatabase
} = require('../utils/workspaceDatabase');

const {
  runWithDatabase
} = require('../utils/databaseContext');

module.exports = async function workspaceContext(req, res, next) {
  if (process.env.DEMO_MODE !== 'true') {
    return next();
  }

  if (req.method === 'OPTIONS') return next();

  if (req.path === '/demo/session' && req.method === 'POST') {
    return next();
  }

  const token = req.get('X-Demo-Session');

  if (!validToken(token)) {
    return res.status(401).json({
      error: 'Workspace session required'
    });
  }

  try {
    const session = await DemoSession.findOne({
      tokenHash: hashToken(token),
      status: 'READY',
      expiresAt: { $gt: new Date() }
    });

    if (!session) {
      return res.status(401).json({
        error: 'Workspace expired or unavailable'
      });
    }

    req.demoSessionId = session._id.toString();

    const connection = getWorkspaceDatabase(
      session.databaseName
    );

    return runWithDatabase(connection, () => next());

  } catch {
    res.status(503).json({
      error: 'Workspace temporarily unavailable'
    });
  }
};
