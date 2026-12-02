const jwt = require('jsonwebtoken');
const User = require('../utils/workspaceModel')(require('../models/User'));

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'chainguard',
      audience: 'chainguard-api'
    });


    if (process.env.DEMO_MODE === 'true' &&
        (!req.demoSessionId ||
         decoded.demoSessionId !== req.demoSessionId)) {
      return res.status(401).json({
        error: 'Token does not belong to this workspace'
      });
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or deactivated' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`
      });
    }
    next();
  };
};

const generateToken = (userId, demoSessionId) => {
  return jwt.sign(
    { userId, demoSessionId },
    process.env.JWT_SECRET,
    {
      expiresIn: '1h',
      algorithm: 'HS256',
      issuer: 'chainguard',
      audience: 'chainguard-api'
    }
  );
};

module.exports = { authenticate, authorize, generateToken };
