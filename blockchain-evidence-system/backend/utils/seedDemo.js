require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');

const accounts = [
  ['ADMIN', 'System Administrator', 'admin'],
  ['POLICE', 'Investigation Officer', 'police'],
  ['FORENSIC', 'Forensic Analyst', 'forensic'],
  ['AUDITOR', 'Compliance Auditor', 'auditor']
];

async function seed() {
  const uri = process.env.DEMO_MONGO_URI;

  if (!uri) throw new Error('DEMO_MONGO_URI required');

  await mongoose.connect(uri);

  if (mongoose.connection.name !== 'chainguard_demo') {
    throw new Error('Refusing to seed a non-demo database');
  }

  for (const [role, name, alias] of accounts) {
    const email = `${alias}@example.com`;

    if (await User.findOne({ email })) continue;

    await User.create({
      name,
      email,
      password: 'ChainGuard-Demo-2026!',
      role,
      department: 'Research Division',
      badgeNumber: `CG-DEMO-${role}`,
      isActive: true
    });

    console.log(`${role}: account created`);
  }
}

seed()
  .catch(err => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
