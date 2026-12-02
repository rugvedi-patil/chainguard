require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');
const Case = require('../models/Case');

async function seed() {
  await mongoose.connect(process.env.DEMO_MONGO_URI);

  if (mongoose.connection.name !== 'chainguard_demo') {
    throw new Error('Incorrect database');
  }

  const police = await User.findOne({ email: 'police@example.com' });
  const forensic = await User.findOne({ email: 'forensic@example.com' });

  if (!police || !forensic) throw new Error('Demo accounts missing');

  const cases = [
    ['Unauthorized Network Access', 'CYBERCRIME', 'HIGH', 'UNDER_INVESTIGATION'],
    ['Financial Transaction Anomaly', 'FRAUD', 'CRITICAL', 'OPEN'],
    ['Digital Identity Compromise', 'CYBERCRIME', 'HIGH', 'UNDER_INVESTIGATION'],
    ['Corporate Data Exfiltration', 'CYBERCRIME', 'CRITICAL', 'OPEN'],
    ['Document Integrity Investigation', 'FRAUD', 'MEDIUM', 'CLOSED'],
    ['Suspicious Endpoint Activity', 'CYBERCRIME', 'LOW', 'ARCHIVED']
  ];

  for (const [title, category, priority, status] of cases) {
    if (await Case.findOne({ title })) continue;

    await Case.create({
      title,
      category,
      priority,
      status,
      description: 'Fictional investigation created for research and demonstration.',
      incidentDate: new Date(),
      location: 'Simulation Environment',
      assignedOfficer: police._id,
      assignedForensic: forensic._id,
      tags: ['synthetic', 'research']
    });

    console.log('Created:', title);
  }
}

seed()
  .catch(err => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
