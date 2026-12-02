import React from 'react';
import {
  Users, FolderOpen, HardDrive,
  AlertTriangle, ShieldCheck, Clock
} from 'lucide-react';
import IntegrityMonitor from './IntegrityMonitor';

const Metric = ({Icon,label,value,warning}) => (
  <div className="cg-command-metric">
    <Icon size={19} color={warning?'#d58a80':'#8eb59a'}/>
    <strong style={{color:warning?'#d58a80':undefined}}>
      {value ?? '—'}
    </strong>
    <span>{label}</span>
  </div>
);

export default function AdminCommand({stats}) {
  const roles = ['ADMIN','POLICE','FORENSIC','AUDITOR'];
  const roleData = Array.isArray(stats?.usersByRole)
    ? stats.usersByRole : null;

  const max = Math.max(1,...(roleData || []).map(r=>r.count));

  return (
    <section className="cg-admin-command">
      <header className="cg-section-heading">
        <div>
          <div className="cg-eyebrow">01 / Operational intelligence</div>
          <h2>System overview</h2>
        </div>
        <span className="cg-eyebrow">
          {stats ? 'Snapshot loaded' : 'Statistics unavailable'}
        </span>
      </header>

      <div className="cg-command-grid">
        <article className="cg-command-panel">
          <div className="cg-panel-heading">
            <ShieldCheck size={18}/>
            <h3>Evidence integrity</h3>
          </div>

          <IntegrityMonitor stats={stats}/>

          <div className="cg-integrity-legend">
            <span>Verified <b>{stats?.verifiedEvidence ?? '—'}</b></span>
            <span>Pending <b>{stats?.pendingEvidence ?? '—'}</b></span>
            <span>Tampered <b>{stats?.tamperedEvidence ?? '—'}</b></span>
          </div>
        </article>

        <div className="cg-command-metrics">
          <Metric Icon={Users} label="Active personnel"
            value={stats?.totalUsers}/>
          <Metric Icon={FolderOpen} label="Total cases"
            value={stats?.totalCases}/>
          <Metric Icon={HardDrive} label="Evidence records"
            value={stats?.totalEvidence}/>
          <Metric Icon={AlertTriangle} label="Tampered records"
            value={stats?.tamperedEvidence}
            warning={stats?.tamperedEvidence>0}/>
        </div>

        <article className="cg-command-panel">
          <div className="cg-panel-heading">
            <Users size={18}/>
            <h3>Personnel distribution</h3>
          </div>

          <div className="cg-personnel-chart">
            {roles.map(role=>{
              const count = roleData
                ? roleData.find(r=>r._id===role)?.count ?? 0
                : null;

              return (
                <div key={role}>
                  <div className="cg-personnel-label">
                    <span>{role}</span>
                    <strong>{count ?? '—'}</strong>
                  </div>
                  <div className="cg-personnel-track">
                    <div style={{width:`${(count??0)/max*100}%`}}/>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cg-eyebrow mt-4">
            Includes inactive accounts
          </div>
        </article>

        <article className="cg-command-panel">
          <div className="cg-panel-heading">
            <Clock size={18}/>
            <h3>Personnel authorization</h3>
          </div>

          <div className="cg-approval-count">
            {stats?.pendingApprovals ?? '—'}
            <span>Inactive accounts</span>
          </div>

          <div className="cg-authorization-list">
            {(stats?.recentRegistrations || []).map(person=>(
              <div key={person._id} className="cg-person-row">
                <div className="cg-person-avatar">
                  {person.name?.charAt(0) || '?'}
                </div>
                <div>
                  <strong>{person.name}</strong>
                  <small>{person.role}</small>
                </div>
                <span className="cg-review-label">INACTIVE</span>
              </div>
            ))}

            {!stats?.recentRegistrations?.length && (
              <p className="cg-empty-state">
                {stats?'No inactive accounts listed.':'Data unavailable.'}
              </p>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
