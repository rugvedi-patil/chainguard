const protectDemoAccounts = require('../middleware/protectDemoAccounts');
const express  = require('express');
const router   = express.Router();
const User     = require('../utils/workspaceModel')(require('../models/User'));
const Evidence = require('../utils/workspaceModel')(require('../models/Evidence'));
const Case     = require('../utils/workspaceModel')(require('../models/Case'));
const { authenticate, authorize } = require('../middleware/auth');
const { createAuditLog }          = require('../utils/auditLogger');

// GET /api/admin/users — list all users (with optional filters)
router.get('/users', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { role, isActive, pending, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (role)                        filter.role     = role;
    if (isActive !== undefined)      filter.isActive = isActive === 'true';
    if (pending   === 'true')        filter.isActive = false; // pending = inactive

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({ users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/users/pending — quick endpoint to show pending approvals
router.get('/users/pending', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const users = await User.find({ isActive: false }).sort({ createdAt: -1 });
    res.json({ users, count: users.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/users — admin directly creates a user (active immediately)
router.post('/users', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { name, email, password, walletAddress, role, department, badgeNumber } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password and role are required' });
    }

    if (typeof password !== 'string' ||
        password.length < 12 ||
        Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({
        error: 'Password must contain at least 12 characters and at most 72 UTF-8 bytes'
      });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'Email already registered' });

    const user = new User({
      name,
      email,
      password,
      walletAddress: walletAddress ? walletAddress.toLowerCase() : undefined,
      role,
      department,
      badgeNumber,
      isActive:  true,  // admin-created users are active immediately
      createdBy: req.user._id
    });

    await user.save();

    await createAuditLog({
      action:           'USER_CREATE',
      performedBy:      req.user._id,
      performedByEmail: req.user.email,
      performedByRole:  req.user.role,
      targetResource:   'USER',
      targetId:         user._id,
      details:          { createdEmail: email, role },
      severity:         'HIGH'
    });

    res.status(201).json({ user });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/users/:id/role — change a user's role
router.put('/users/:id/role', authenticate, authorize('ADMIN'), protectDemoAccounts, async (req, res) => {
  try {
    const { role } = req.body;
    const validRoles = ['ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be ADMIN, POLICE, FORENSIC or AUDITOR' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const prevRole = user.role;
    user.role = role;
    await user.save();

    await createAuditLog({
      action:           'ROLE_ASSIGN',
      performedBy:      req.user._id,
      performedByEmail: req.user.email,
      performedByRole:  req.user.role,
      targetResource:   'USER',
      targetId:         user._id,
      details:          { prevRole, newRole: role, targetEmail: user.email },
      severity:         'HIGH'
    });

    res.json({ user, message: `Role changed from ${prevRole} to ${role}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/users/:id/approve — approve a pending registration
router.put('/users/:id/approve', authenticate, authorize('ADMIN'), protectDemoAccounts, async (req, res) => {
  try {
    const { role } = req.body; // admin can set final role on approval
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.isActive = true;
    if (role && ['ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'].includes(role)) {
      user.role = role;
    }
    await user.save();

    await createAuditLog({
      action:           'ADMIN_ACTION',
      performedBy:      req.user._id,
      performedByEmail: req.user.email,
      performedByRole:  req.user.role,
      targetResource:   'USER',
      targetId:         user._id,
      details:          { action: 'APPROVED', targetEmail: user.email, role: user.role },
      severity:         'HIGH'
    });

    res.json({ user, message: `${user.name} has been approved and can now login` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/users/:id/toggle-active — activate or deactivate
router.put('/users/:id/toggle-active', authenticate, authorize('ADMIN'), protectDemoAccounts, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: 'You cannot deactivate your own account' });
    }

    user.isActive = !user.isActive;
    await user.save();

    await createAuditLog({
      action:           user.isActive ? 'ADMIN_ACTION' : 'USER_DEACTIVATE',
      performedBy:      req.user._id,
      performedByEmail: req.user.email,
      performedByRole:  req.user.role,
      targetResource:   'USER',
      targetId:         user._id,
      details:          { isActive: user.isActive, targetEmail: user.email },
      severity:         'HIGH'
    });

    res.json({
      user,
      message: user.isActive ? `${user.name} activated` : `${user.name} deactivated`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/dashboard-stats
router.get('/dashboard-stats', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const [
      totalUsers, pendingApprovals, totalCases, totalEvidence,
      pendingEvidence, verifiedEvidence, tamperedEvidence,
      usersByRole, recentRegistrations
    ] = await Promise.all([
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),        // pending approvals count
      Case.countDocuments(),
      Evidence.countDocuments({ isDeleted: false }),
      Evidence.countDocuments({ verificationStatus: 'PENDING' }),
      Evidence.countDocuments({ verificationStatus: 'VERIFIED' }),
      Evidence.countDocuments({ verificationStatus: 'TAMPERED' }),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      User.find({ isActive: false }).sort({ createdAt: -1 }).limit(5)
        .select('name email role createdAt department badgeNumber')
    ]);

    res.json({
      totalUsers, pendingApprovals, totalCases, totalEvidence,
      pendingEvidence, verifiedEvidence, tamperedEvidence,
      usersByRole, recentRegistrations
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
