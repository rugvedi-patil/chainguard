const User = require('../utils/workspaceModel')(
  require('../models/User')
);

module.exports = async function protectDemoAccounts(req, res, next) {
  if (process.env.DEMO_MODE !== 'true') return next();

  try {
    const user = await User.findById(req.params.id);

    if (user && [
      'admin@example.com',
      'police@example.com',
      'forensic@example.com',
      'auditor@example.com'
    ].includes(user.email)) {
      return res.status(403).json({
        error: 'Default workspace accounts cannot be modified. Create additional personnel to test account management.'
      });
    }

    next();
  } catch {
    res.status(400).json({ error: 'Invalid personnel request' });
  }
};
