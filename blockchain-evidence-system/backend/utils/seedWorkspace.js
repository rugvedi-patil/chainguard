const mongoose = require('mongoose');

async function seedWorkspace(connection) {
  const User = connection.models.User;
  const Case = connection.models.Case;

  const accounts = [
    ['ADMIN', 'System Administrator', 'admin'],
    ['POLICE', 'Investigation Officer', 'police'],
    ['FORENSIC', 'Forensic Analyst', 'forensic'],
    ['AUDITOR', 'Compliance Auditor', 'auditor']
  ];

  const users = {};

  for (const [role, name, alias] of accounts) {
    users[role] = await User.create({
      name,
      email: `${alias}@example.com`,
      password: 'ChainGuard-Demo-2026!',
      role,
      department: 'Research Division',
      badgeNumber: `CG-DEMO-${role}`,
      isActive: true
    });
  }

  const cases = [
    ['Unauthorized Network Access', 'CYBERCRIME', 'HIGH', 'UNDER_INVESTIGATION'],
    ['Financial Transaction Anomaly', 'FRAUD', 'CRITICAL', 'OPEN'],
    ['Digital Identity Compromise', 'CYBERCRIME', 'HIGH', 'UNDER_INVESTIGATION'],
    ['Corporate Data Exfiltration', 'CYBERCRIME', 'CRITICAL', 'OPEN'],
    ['Document Integrity Investigation', 'FRAUD', 'MEDIUM', 'CLOSED'],
    ['Suspicious Endpoint Activity', 'CYBERCRIME', 'LOW', 'ARCHIVED']
  ];

  for (const [title, category, priority, status] of cases) {
    await Case.create({
      title,
      category,
      priority,
      status,
      description: 'Fictional investigation for demonstration and research.',
      incidentDate: new Date(),
      location: 'Simulation Environment',
      assignedOfficer: users.POLICE._id,
      assignedForensic: users.FORENSIC._id,
      tags: ['synthetic', 'research']
    });
  }

  return { users: 4, cases: 6 };
}

module.exports = { seedWorkspace };
