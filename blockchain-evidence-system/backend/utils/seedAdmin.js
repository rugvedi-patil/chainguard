const User = require('../models/User');

const createDefaultAdmin = async () => {
  const existing = await User.findOne({ role: 'ADMIN' });
  if (existing) return;

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 16 ||
      Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Secure administrator credentials required');
  }

  await User.create({
    name: 'System Administrator',
    email,
    password,
    role: 'ADMIN',
    department: 'Administration',
    isActive: true
  });

  console.log('Administrator initialized');
};

module.exports = { createDefaultAdmin };
