const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const DemoSession = require('../models/DemoSession');
const { createSessionCredentials } = require('../utils/demoSession');
const { getWorkspaceDatabase } = require('../utils/workspaceDatabase');
const { seedWorkspace } = require('../utils/seedWorkspace');

let provisioning = false;

const sessionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false
});

router.post('/session', sessionLimiter, async (req, res) => {
  if (process.env.DEMO_MODE !== 'true') {
    return res.status(404).json({ error: 'Demo unavailable' });
  }

  if (provisioning) {
    return res.status(503).json({
      error: 'Workspace provisioning busy. Please retry shortly.'
    });
  }

  provisioning = true;
  let session;

  try {
    const count = await DemoSession.countDocuments({
      status: { $in: ['READY', 'INITIALIZING'] },
      expiresAt: { $gt: new Date() }
    });

    if (count >= 10) {
      return res.status(503).json({
        error: 'All demonstration workspaces are currently occupied'
      });
    }

    const credentials = createSessionCredentials();

    session = await DemoSession.create({
      tokenHash: credentials.tokenHash,
      databaseName: credentials.databaseName,
      expiresAt: credentials.expiresAt
    });

    const connection = getWorkspaceDatabase(
      credentials.databaseName
    );

    await seedWorkspace(connection);

    session.status = 'READY';
    await session.save();

    res.set('Cache-Control', 'no-store');

    res.status(201).json({
      sessionToken: credentials.token,
      expiresAt: credentials.expiresAt
    });

  } catch (err) {
    console.error('Workspace initialization failed:', {
      name: err.name,
      code: err.code,
      message: String(err.message).replace(/mongodb(?:\+srv)?:\/\/[^\s]+/g, '[REDACTED]')
    });

    if (session) {
      await DemoSession.updateOne(
        { _id: session._id },
        { $set: { status: 'FAILED' } }
      ).catch(() => {});
    }

    res.status(500).json({
      error: 'Unable to initialize workspace'
    });
  } finally {
    provisioning = false;
  }
});

module.exports = router;
