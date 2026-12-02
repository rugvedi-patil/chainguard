const express  = require('express');
const router   = express.Router();
const crypto   = require('crypto'); // Node built-in
const User     = require('../models/User');
const { generateToken, authenticate } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');

// Safe ethers loader — works even if ethers not installed yet
function getEthers() {
  try { return require('ethers').ethers; } catch (e) { return null; }
}

// ─────────────────────────────────────────────────────────────────
// POST /api/auth/register
// Anyone can register. Account starts INACTIVE — admin must approve.
// ─────────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, walletAddress, department, badgeNumber, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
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

// ─────────────────────────────────────────────────────────────────
// POST /api/auth/login  (Email + Password)
// ─────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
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

    const token = generateToken(user._id);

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
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// POST /api/auth/wallet-login  (MetaMask)
// ─────────────────────────────────────────────────────────────────
router.post('/wallet-login', async (req, res) => {
  try {
    const { walletAddress, signature, message } = req.body;

    if (!walletAddress || !signature || !message) {
      return res.status(400).json({ error: 'walletAddress, signature and message are required' });
    }

    // Verify the MetaMask signature if ethers is available
    const ethers = getEthers();
    if (ethers) {
      try {
        const recovered = ethers.verifyMessage(message, signature);
        if (recovered.toLowerCase() !== walletAddress.toLowerCase()) {
          return res.status(401).json({ error: 'Signature verification failed — wallet mismatch' });
        }
      } catch (e) {
        return res.status(400).json({ error: 'Invalid signature' });
      }
    } else {
      console.warn('⚠️  ethers not installed — skipping signature verification');
    }

    const user = await User.findOne({ walletAddress: walletAddress.toLowerCase() });

    if (!user) {
      return res.status(404).json({
        error: 'No account linked to this wallet. Please register first — an admin will activate your account.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        error: 'Your account is pending admin approval. Please contact your administrator.',
        pendingApproval: true
      });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id);

    await createAuditLog({
      action:           'WALLET_LOGIN',
      performedBy:      user._id,
      performedByEmail: user.email,
      performedByRole:  user.role,
      walletAddress:    walletAddress.toLowerCase(),
      targetResource:   'USER',
      targetId:         user._id,
      details:          { loginMethod: 'wallet', walletAddress },
      ipAddress:        req.ip,
      severity:         'MEDIUM'
    });

    res.json({ token, user });
  } catch (err) {
    console.error('Wallet login error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// GET /api/auth/me  — get current logged-in user
// ─────────────────────────────────────────────────────────────────
router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
