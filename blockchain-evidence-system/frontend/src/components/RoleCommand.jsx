import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
  Shield, Fingerprint, ClipboardList, FolderOpen,
  AlertTriangle, CheckCircle, ArrowUpRight
} from 'lucide-react';

const configs = {
  POLICE: {
    title: 'Investigation Command',
    code: 'INV / 01',
    icon: Shield,
    description: 'Assigned investigations and evidence collection.',
    queue: 'Investigation Priority Queue',
    actions: [
      ['/cases', 'Assigned Investigations']
    ]
  },
  FORENSIC: {
    title: 'Integrity Laboratory',
    code: 'DFL / 02',
    icon: Fingerprint,
    description: 'Cryptographic examination and evidence integrity.',
    queue: 'Assigned Examination Cases',
    actions: [
      ['/cases', 'Examination Cases'],
      ['/blockchain', 'Blockchain Explorer']
    ]
  },
  AUDITOR: {
    title: 'Compliance Observatory',
    code: 'AUD / 03',
    icon: ClipboardList,
    description: 'Evidence provenance and operational accountability.',
    queue: 'Case Oversight Register',
    actions: [
      ['/audit', 'Audit Records'],
      ['/blockchain', 'Blockchain Explorer'],
      ['/cases', 'Case Register']
    ]
  }
};

function Graphic({ role }) {
  return (
    <svg viewBox="0 0 320 220" className="cg-role-graphic"
      fill="none" stroke="currentColor">
      {role === 'POLICE' ? (
        <>
          {[30,55,80,105].map(r => (
            <circle key={r} cx="160" cy="110" r={r}
              opacity=".35"/>
          ))}
          <path d="M40 110H280 M160 0V220" opacity=".4"/>
          <path d="M160 110L240 42A105 105 0 0 1 265 110Z"
            fill="currentColor" opacity=".12"/>
          {[[120,65],[210,145],[190,80],[90,145]].map(([x,y],i) =>
            <circle key={i} cx={x} cy={y} r="4"
              fill="currentColor"/>)}
        </>
      ) : role === 'FORENSIC' ? (
        <>
          {Array.from({length:9},(_,i) => (
            <ellipse key={i} cx="160" cy="110"
              rx={25+i*9} ry={45+i*7}
              transform="rotate(-35 160 110)" opacity=".4"/>
          ))}
          <path d="M45 110H275" strokeWidth="2"/>
          <rect x="65" y="30" width="190" height="160"
            strokeDasharray="5 8" opacity=".5"/>
        </>
      ) : (
        <>
          {Array.from({length:6},(_,i) => (
            <g key={i}>
              <rect x="75" y={18+i*32} width="170" height="22"
                rx="3" opacity=".5"/>
              <path d={`M90 ${29+i*32}h95`} opacity=".4"/>
              <path d={`M213 ${29+i*32}l5 5 9 -10`}/>
            </g>
          ))}
          <path d="M55 18V200 M265 18V200"
            strokeDasharray="3 7" opacity=".3"/>
        </>
      )}
    </svg>
  );
}

export default function RoleCommand({ user }) {
  const role = user.role;
  const config = configs[role];
  const Icon = config.icon;

  const [cases, setCases] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [evidenceReady, setEvidenceReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(false);
      setEvidenceReady(false);
      setCases([]);
      setEvidence([]);

      try {
        const response = await axios.get('/cases?limit=100');
        const items = response.data.cases || [];

        if (!active) return;
        setCases(items);

        if (role !== 'POLICE') {
          const results = await Promise.allSettled(
            items.map(c => axios.get(`/evidence/case/${c._id}`))
          );

          if (!active) return;

          const valid = results.every(r =>
            r.status === 'fulfilled' &&
            (Array.isArray(r.value.data) ||
             Array.isArray(r.value.data.evidence))
          );

          if (valid) {
            setEvidence(results.flatMap(r =>
              Array.isArray(r.value.data)
                ? r.value.data
                : r.value.data.evidence
            ));
            setEvidenceReady(true);
          }
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => { active = false; };
  }, [role, user._id]);

  const count = status =>
    evidence.filter(e => e.verificationStatus === status).length;

  const activeCases = cases.filter(c =>
    ['OPEN','UNDER_INVESTIGATION'].includes(c.status)
  );

  const priorityCases = activeCases.filter(c =>
    ['HIGH','CRITICAL'].includes(c.priority)
  );

  const metrics = role === 'POLICE' ? [
    ['Active investigations', activeCases.length],
    ['Priority investigations', priorityCases.length],
    ['Evidence submitted', cases.reduce(
      (sum,c) => sum + (c.evidenceCount || 0), 0)]
  ] : role === 'FORENSIC' ? [
    ['Pending verification', evidenceReady ? count('PENDING') : '—'],
    ['Verified evidence', evidenceReady ? count('VERIFIED') : '—'],
    ['Tampered evidence', evidenceReady ? count('TAMPERED') : '—']
  ] : [
    ['Cases reviewed', cases.length],
    ['Custody events', evidenceReady ? evidence.reduce(
      (sum,e) => sum + (e.chainOfCustody?.length || 0), 0) : '—'],
    ['Integrity exceptions', evidenceReady
      ? count('TAMPERED') + count('FAILED') : '—']
  ];

  const priorities = {CRITICAL:0,HIGH:1,MEDIUM:2,LOW:3};
  const ordered = [...cases].sort((a,b) =>
    (priorities[a.priority] ?? 4) -
    (priorities[b.priority] ?? 4)
  );

  return (
    <div className={`cg-role-command cg-role-${role.toLowerCase()}`}>
      <section className="cg-role-hero">
        <div className="cg-role-copy">
          <div className="cg-eyebrow">
            CHAINGUARD / {config.code}
          </div>
          <Icon size={30}/>
          <h1>{config.title}</h1>
          <p>{config.description}</p>
          <div className="cg-eyebrow">{user.name}</div>
        </div>
        <Graphic role={role}/>
      </section>

      {error && <p>Workspace data could not be loaded.</p>}

      <div className="cg-role-metrics">
        {metrics.map(([label,value],i) => (
          <article key={label} className="glass-card cg-role-metric">
            <span className="cg-eyebrow">METRIC / 0{i+1}</span>
            <strong>{loading || error ? '—' : value}</strong>
            <span>{label}</span>
          </article>
        ))}
      </div>

      <div className="cg-role-workspace">
        <section className="glass-card p-5">
          <div className="cg-role-section-heading">
            <h2>{config.queue}</h2>
            <Link to="/cases">View register <ArrowUpRight size={14}/></Link>
          </div>

          {loading ? <p>Loading workspace...</p> :
           ordered.length === 0 ? <p>No cases available.</p> :
           ordered.map(c => (
            <Link key={c._id} to={`/cases/${c._id}`}
              className="cg-role-case">
              <FolderOpen size={18}/>
              <div>
                <strong>{c.title}</strong>
                <small>{c.caseNumber} / {c.evidenceCount || 0} evidence</small>
              </div>
              <span data-priority={c.priority}>{c.priority}</span>
            </Link>
          ))}
        </section>

        <section className="glass-card p-5">
          <h2>Operational Access</h2>

          {config.actions.map(([to,label]) => (
            <Link className="cg-role-action" key={to} to={to}>
              {label}<ArrowUpRight size={14}/>
            </Link>
          ))}

          <div className="cg-role-note">
            <CheckCircle size={16}/>
            Role-based authenticated workspace
          </div>

          <div className="cg-role-note">
            <AlertTriangle size={16}/>
            Public demonstration actions are restricted.
          </div>

          <small>Metrics reflect the cases loaded in this workspace.</small>
        </section>
      </div>
    </div>
  );
}
