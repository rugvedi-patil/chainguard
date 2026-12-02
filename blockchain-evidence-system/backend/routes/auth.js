const express  = require('express');
const router   = express.Router();
const crypto   = require('crypto'); // Node built-in
const User     = require('../utils/workspaceModel')(require('../models/User'));
const { generateToken, authenticate } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');

// Safe ethers loader — works even if ethers not installed yet
function getEthers() {
  try { return require('ethers').ethers; } catch (e) { return null; }
}

// POST /api/auth/register
// Anyone can register. Account starts INACTIVE — admin must approve.
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, walletAddress, department, badgeNumber, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    if (typeof password !== 'string' ||
        password.length < 12 ||
        Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ error: 'Password must contain at least 12 characters and at most 72 UTF-8 bytes' });
    }

    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    if (walletAddress) {
      const existingWallet = await User.findOne({ walletAddress: walletAddress.toLowerCase() });
      if (existingWallet) {
        return res.status(409).json({ error: 'Wallet address already linked to another account' });
      }
    }

    // Only allow valid non-admin roles on self-registration
    const allowedRoles = ['POLICE', 'FORENSIC', 'AUDITOR'];
    const assignedRole = allowedRoles.includes(role) ? role : 'POLICE';

    const user = new User({
      name,
      email,
      password,
      walletAddress: walletAddress ? walletAddress.toLowerCase() : undefined,
      department,
      badgeNumber,
      role:     assignedRole,
      isActive: false,   // ← MUST be approved by admin before they can login
    });

    await user.save();

    await createAuditLog({
      action:           'USER_REGISTER',
      performedBy:      user._id,
      performedByEmail: user.email,
      performedByRole:  user.role,
      targetResource:   'USER',
      targetId:         user._id,
      details:          { email: user.email, role: user.role, pendingApproval: true },
      ipAddress:        req.ip,
      severity:         'LOW'
    });

    // Don't issue a token yet — they can't login until admin activates them
    res.status(201).json({
      message: 'Registration successful! Your account is pending admin approval. You will be notified once activated.',
      user: {
        _id:        user._id,
        name:       user.name,
        email:      user.email,
        role:       user.role,
        isActive:   user.isActive,
      }
    });
  } catch (err) {
    console.error('Register error:', err.message);
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login  (Email + Password)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password ||
      email.length > 254 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if pending approval
    if (!user.isActive) {
      return res.status(403).json({
        error: 'Your account is pending admin approval. Please contact your administrator.',
        pendingApproval: true
      });
    }

    const isValid = await user.comparePassword(password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id, req.demoSessionId);

    await createAuditLog({
      action:           'USER_LOGIN',
      performedBy:      user._id,
      performedByEmail: user.email,
      performedByRole:  user.role,
      targetResource:   'USER',
      targetId:         user._id,
      details:          { loginMethod: 'email' },
      ipAddress:        req.ip,
      severity:         'LOW'
    });

    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Authentication unavailable' });
  }
});

// POST /api/auth/wallet-login  (MetaMask)

const WalletChallenge = require('../utils/workspaceModel')(require('../models/WalletChallenge'));
const {
  normalizeAddress,
  createChallenge,
  verifyChallenge
} = require('../utils/walletAuth');

const walletLimiter = require('express-rate-limit')({
  windowMs: 5 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false
});

router.post('/wallet-challenge', walletLimiter, async (req, res) => {
  try {
    const challenge = createChallenge(
      req.body.walletAddress,
      process.env.FRONTEND_URL || 'http://localhost:5173'
    );

    await WalletChallenge.create(challenge);

    res.set('Cache-Control', 'no-store');
    res.json({
      nonce: challenge.nonce,
      message: challenge.message,
      expiresAt: challenge.expiresAt
    });
  } catch {
    res.status(400).json({
      error: 'Unable to create wallet challenge'
    });
  }
});

router.post('/wallet-login', walletLimiter, async (req, res) => {
  try {
    const { walletAddress, signature, nonce } = req.body;
    const address = normalizeAddress(walletAddress);

    if (typeof nonce !== 'string' ||
        !/^[a-f0-9]{64}$/.test(nonce) ||
        typeof signature !== 'string') {
      return res.status(400).json({
        error: 'Invalid authentication request'
      });
    }

    const challenge = await WalletChallenge.findOne({
      walletAddress: address,
      nonce,
      expiresAt: { $gt: new Date() }
    });

    if (!verifyChallenge(challenge, signature, address)) {
      return res.status(401).json({
        error: 'Invalid or expired wallet challenge'
      });
    }

    const consumed = await WalletChallenge.findOneAndDelete({
      _id: challenge._id,
      expiresAt: { $gt: new Date() }
    });

    if (!consumed) {
      return res.status(401).json({
        error: 'Wallet challenge already used or expired'
      });
    }

    const user = await User.findOne({
      walletAddress: address
    });

    if (!user || !user.isActive) {
      return res.status(403).json({
        error: 'Wallet account unavailable or awaiting approval'
      });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id, req.demoSessionId);

    await createAuditLog({
      action: 'WALLET_LOGIN',
      performedBy: user._id,
      performedByEmail: user.email,
      performedByRole: user.role,
      walletAddress: address,
      targetResource: 'USER',
      targetId: user._id,
      ipAddress: req.ip,
      severity: 'MEDIUM'
    });

    res.set('Cache-Control', 'no-store');
    res.json({ token, user });

  } catch {
    res.status(400).json({
      error: 'Wallet authentication failed'
    });
  }
});

router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
