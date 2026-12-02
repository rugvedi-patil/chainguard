require('dotenv').config();

if (Buffer.byteLength(process.env.JWT_SECRET || '') < 32) {
  throw new Error('Secure JWT_SECRET required');
}

if (!/^[a-fA-F0-9]{64}$/.test(
    process.env.EVIDENCE_ENCRYPTION_KEY || '')) {
  throw new Error('Evidence encryption key required');
}



const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

// Startup diagnostics
console.log('\n================================================');
console.log('  ChainGuard Backend Starting...');
console.log('================================================');
console.log('FRONTEND_URL :', process.env.FRONTEND_URL  || 'using default http://localhost:5173');
console.log('================================================\n');

// Inject JWT fallback so login never throws "secretOrPrivateKey must have a value"
if (!process.env.JWT_SECRET ||
    Buffer.byteLength(process.env.JWT_SECRET) < 32) {
  throw new Error('Secure JWT_SECRET required');
}

const authRoutes     = require('./routes/auth');
const caseRoutes     = require('./routes/cases');
const evidenceRoutes = require('./routes/evidence');
const adminRoutes    = require('./routes/admin');
const auditRoutes    = require('./routes/audit');
const { createDefaultAdmin } = require('./utils/seedAdmin');
const { initBlockchain } = require('./utils/blockchain');

const app = express();

app.use((req, res, next) => {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.PUBLIC_ACCESS_ENABLED !== 'true'
  ) {
    if (req.method === 'GET' && req.path === '/health') {
      return res.json({ status: 'ok' });
    }

    return res.status(503).json({
      error: 'ChainGuard beta is temporarily closed'
    });
  }

  next();
});


app.disable('x-powered-by');

app.use(require('helmet')({
  strictTransportSecurity:
    process.env.NODE_ENV === 'production'
      ? { maxAge: 31536000 }
      : false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'none'"]
    }
  }
}));

app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});




// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1500,
  standardHeaders: true,
  legacyHeaders: false,
  skip: req => req.method === 'OPTIONS',
  message: { error: 'Too many requests, please try again later.' }
});

// CORS — allow Vite on any local port
app.use(cors({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true); // allow curl/Postman
    const allowed = [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174',
      process.env.FRONTEND_URL,
    ].filter(Boolean);
    if (allowed.includes(origin)) return callback(null, true);
    callback(new Error('CORS blocked: ' + origin));
  },
  credentials: true
}));

app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: true, limit: '256kb' }));
app.use(morgan('dev'));
app.use('/api', limiter);

app.use('/api', require('./middleware/workspaceContext'));
app.use('/api', require('./middleware/demoProtection'));
app.use('/api', require('./middleware/workspaceQuota'));
app.use('/api/demo', require('./routes/demo'));


// Routes
app.use('/api/auth',     authRoutes);
app.use('/api/cases',    caseRoutes);
app.use('/api/workflow', require('./routes/workflow'));
app.use('/api/examination', require('./routes/examination'));
app.use('/api/exceptions', require('./routes/exceptions'));
app.use('/api/incidents', require('./routes/incidents'));



app.use('/api/evidence', evidenceRoutes);
app.use('/api/network', require('./routes/network'));
app.use('/api/admin',    adminRoutes);
app.use('/api/audit',    auditRoutes);

// Health check — open http://localhost:5000/health to verify everything
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    jwtOk: !!process.env.JWT_SECRET,
    pinataOk: !!process.env.PINATA_API_KEY,
    contract: process.env.CONTRACT_ADDRESS || 'not configured',

    timestamp: new Date().toISOString(),
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.originalUrl });
});

// Connect DB and start
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/evidence_db';

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    await initBlockchain();

    if (process.env.DEMO_MODE === 'true') {
      if (mongoose.connection.name !== 'chainguard_demo') {
        throw new Error('Demo database isolation required');
      }
      console.log('Public demonstration mode enabled');

      const { cleanupWorkspaces } = require('./utils/workspaceCleanup');

      const cleanup = () => cleanupWorkspaces().catch(() => {
        console.error('Workspace cleanup failed');
      });

      await cleanup();
      setInterval(cleanup, 5 * 60 * 1000).unref();

    } else {
      await createDefaultAdmin();
    }

    app.listen(PORT, () => {
      console.log('\n Server ready:');
      console.log('   http://localhost:' + PORT + '/health');
      console.log('   POST http://localhost:' + PORT + '/api/auth/login');
      console.log('   POST http://localhost:' + PORT + '/api/auth/wallet-login');
    });
  })
  .catch(err => {
    console.error('MongoDB FAILED:', err.message);
    console.error('Make sure MongoDB is running: mongod');
    process.exit(1);
  });

module.exports = app;
