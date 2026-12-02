import { useState } from 'react';

const roles = [
  ['Administrator', 'admin'],
  ['Police Officer', 'police'],
  ['Forensic Analyst', 'forensic'],
  ['Auditor', 'auditor']
];

export default function DemoCredentials({ onSelect }) {
  const [selected, setSelected] = useState('admin');

  return (
    <section className="cg-demo-credentials">
      <h4>Demo Credentials</h4>

      <div className="cg-demo-roles">
        {roles.map(([label, role]) => (
          <button
            key={role}
            type="button"
            aria-pressed={selected === role}
            className={selected === role ? 'selected' : ''}
            onClick={() => {
              setSelected(role);
              onSelect?.(`${role}@example.com`, 'ChainGuard-Demo-2026!');
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="cg-demo-details">
        <div>Email: {selected}@example.com</div>
        <div>Password: ChainGuard-Demo-2026!</div>
      </div>

      <small>Research and demonstration environment</small>
    </section>
  );
}
