const { getDatabase } = require('../utils/databaseContext');

module.exports = async function workspaceQuota(req, res, next) {
  if (process.env.DEMO_MODE !== 'true') return next();

  if (req.method !== 'POST') return next();

  const limits = {
    '/cases': ['Case', 20],
    '/evidence/upload': ['Evidence', 5],
    '/auth/register': ['User', 12],
    '/admin/users': ['User', 12]
  };

  const rule = limits[req.path.replace(/\/$/, '')];

  if (!rule) return next();

  try {
    const db = getDatabase();

    if (!db) {
      return res.status(401).json({
        error: 'Workspace required'
      });
    }

    const [model, limit] = rule;
    const count = await db.models[model].countDocuments();

    if (count >= limit) {
      return res.status(429).json({
        error: 'Workspace resource limit reached'
      });
    }

    next();
  } catch {
    res.status(503).json({
      error: 'Unable to check workspace quota'
    });
  }
};
