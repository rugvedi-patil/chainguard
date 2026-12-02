import IncidentRegister from '../components/IncidentRegister';
import IntegrityExceptions from '../components/IntegrityExceptions';
import RoleCommand from '../components/RoleCommand';
import AdminCommand from '../components/AdminCommand';
import ForensicGraphic from '../components/ForensicGraphic';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Shield, FolderOpen, AlertTriangle, HardDrive,
  Link as LinkIcon, Users, Eye, Cpu, Box, Activity, ExternalLink
} from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, color, sub }) => (
  <div className="glass-card glass-card-hover p-5">
    <div className="flex items-start justify-between mb-3">
      <div className="p-2 rounded-lg" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
        <Icon size={18} style={{ color }} />
      </div>
      <span className="text-xs font-mono text-slate-600">LIVE</span>
    </div>
    <div className="text-3xl font-display font-bold text-white mb-1">{value ?? '—'}</div>
    <div className="text-xs text-slate-500">{label}</div>
    {sub && <div className="text-xs mt-1" style={{ color }}>{sub}</div>}
  </div>
);

const RoleBadgeColor = { ADMIN: '#D58A80', POLICE: '#79AC8B', FORENSIC: '#75B798', AUDITOR: '#C7AA6D' };

export default function Dashboard() {
  const { user } = useAuth();

  if (['POLICE','FORENSIC','AUDITOR'].includes(user?.role)) {

    return (
      <div className="space-y-5">
        <RoleCommand user={user} />
        {user.role === 'AUDITOR' && <>
          <IntegrityExceptions />
          <IncidentRegister />
        </>}
      </div>
    );

  }


  return (
    <div className="space-y-5">
      <AdminDashboard />
      <IncidentRegister />
      <IntegrityExceptions />
    </div>
  );

}

function AdminDashboard() {
  const { user, hasRole } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentCases, setRecentCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [blockNumber, setBlockNumber] = useState(null);
  const [chainConnected, setChainConnected] = useState(false);
  const [onChainCount, setOnChainCount] = useState(null);
  const contractAddr = import.meta.env.VITE_CONTRACT_ADDRESS || '0x5FbDB2315678afecb367f032d93F642f64180aa3';

  useEffect(() => {
    const load = async () => {
      try {
        const [casesRes] = await Promise.all([axios.get('/cases?limit=5')]);
        setRecentCases(casesRes.data.cases || []);
        if (hasRole('ADMIN')) {
          const statsRes = await axios.get('/admin/dashboard-stats');
          setStats(statsRes.data);
        }
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    load();

    const fetchChain = async () => {
      try {
        const { data } = await axios.get('/network/status', {
          timeout: 10000
        });
        setBlockNumber(data.blockNumber ?? null);
        setChainConnected(data.online === true);
      } catch { setChainConnected(false); }
    };
    fetchChain();
    const iv = setInterval(fetchChain, 30000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    axios.get('/audit/blockchain')
      .then(r => setOnChainCount(r.data.count))
      .catch(() => setOnChainCount(null));
  }, []);

  const roleColor = RoleBadgeColor[user?.role] || '#79AC8B';
  const greeting = new Date().getHours() < 12 ? 'Good Morning' : new Date().getHours() < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="space-y-6 animate-fadeIn">
      <section className="cg-command-hero">
        <ForensicGraphic role={user?.role} />

        <div className="cg-hero-content">
          <div className="cg-eyebrow mb-4">
            ChainGuard / Operational workspace
          </div>

          <h1>
            {{
              ADMIN: 'Central Command',
              POLICE: 'Investigation Workspace',
              FORENSIC: 'Digital Forensic Laboratory',
              AUDITOR: 'Compliance & Oversight'
            }[user?.role] || 'Evidence Workspace'}
          </h1>

          <p className="cg-hero-description mt-3">
            {{
              ADMIN: 'Manage authorized personnel, investigations and evidence integrity across the platform.',
              POLICE: 'Manage assigned investigations and preserve the digital chain of custody.',
              FORENSIC: 'Examine assigned evidence and validate cryptographic integrity.',
              AUDITOR: 'Review evidence provenance, audit records and blockchain activity.'
            }[user?.role]}
          </p>

          <div className="flex items-center gap-3 mt-6 flex-wrap">
            <span className="text-sm text-white">
              {user?.name}
            </span>
            <span className="cg-eyebrow">
              {user?.role}
            </span>
            {user?.department && (
              <span className="text-xs text-slate-400">
                {user.department}
              </span>
            )}
            {user?.badgeNumber && (
              <span className="cg-eyebrow">
                #{user.badgeNumber}
              </span>
            )}
          </div>
        </div>
      </section>


      {user?.role === 'ADMIN' && (
        <AdminCommand stats={stats}/>
      )}

      {/* LIVE BLOCKCHAIN PANEL */}
      <div className="rounded-xl p-5" style={{ background:'linear-gradient(135deg,rgba(165,201,175,0.06),rgba(121,172,139,0.03))', border:'1px solid rgba(165,201,175,0.2)' }}>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Cpu size={16} style={{ color:'#A5C9AF' }} />
            <span className="font-display font-bold text-white text-sm">Live Blockchain Status</span>
            <span className="text-xs px-2 py-0.5 rounded font-mono"
              style={{ background: chainConnected ? 'rgba(117,183,152,0.1)' : 'rgba(213,138,128,0.1)', color: chainConnected ? '#75B798' : '#D58A80', border:`1px solid ${chainConnected ? 'rgba(117,183,152,0.25)' : 'rgba(213,138,128,0.25)'}` }}>
              {chainConnected ? '● ONLINE' : '○ OFFLINE'}
            </span>
          </div>
          <Link to="/blockchain" className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors">Open Explorer <ExternalLink size={11} /></Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
          {[
            { label:'NETWORK', value:'Ethereum Sepolia', color:'#75B798', icon:Activity },
            { label:'CHAIN ID', value:'11155111', color:'#A5C9AF', icon:LinkIcon },
            { label:'LATEST BLOCK', value: blockNumber !== null ? `#${blockNumber}` : '—', color:'#A5C9AF', icon:Box },
            { label:'ON-CHAIN RECORDS', value: onChainCount !== null ? onChainCount : '—', color:'#C7AA6D', icon:Shield },
          ].map(({ label, value, color, icon:Icon }) => (
            <div key={label} className="p-3 rounded-lg" style={{ background:'rgba(0,0,0,0.25)', border:`1px solid ${color}18` }}>
              <div className="flex items-center gap-1.5 mb-1.5"><Icon size={11} style={{ color }} /><span className="text-xs font-mono uppercase tracking-widest text-slate-600">{label}</span></div>
              <div className="font-display font-bold text-sm" style={{ color }}>{value}</div>
            </div>
          ))}
        </div>

        <div className="p-2.5 rounded-lg flex items-center gap-2 flex-wrap mb-3" style={{ background:'rgba(0,0,0,0.2)', border:'1px solid rgba(255,255,255,0.05)' }}>
          <span className="text-xs font-mono text-slate-600 uppercase tracking-wider">Contract:</span>
          <span className="text-xs font-mono text-emerald-400 flex-1 break-all">{contractAddr}</span>
          <span className="text-xs font-mono px-2 py-0.5 rounded" style={{ background:'rgba(117,183,152,0.07)', color:'#75B798', border:'1px solid rgba(117,183,152,0.18)' }}>EvidenceStorage.sol</span>
        </div>

        <div className="flex flex-wrap items-center gap-1 text-xs font-mono">
          {[{ label:'SHA-256', color:'#C7AA6D' }, null, { label:'IPFS/Pinata', color:'#79AC8B' }, null, { label:'Ethereum', color:'#A5C9AF' }, null, { label:'MongoDB', color:'#75B798' }]
            .map((item, i) => item === null
              ? <span key={i} className="text-slate-700">→</span>
              : <span key={i} className="px-2 py-0.5 rounded" style={{ background:`${item.color}0d`, border:`1px solid ${item.color}22`, color:item.color }}>{item.label}</span>
            )}
        </div>
      </div>

      {/* Admin stats */}
      {hasRole('ADMIN') && stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Active Users" value={stats.totalUsers} color="#79AC8B" />
          <StatCard icon={FolderOpen} label="Total Cases" value={stats.totalCases} color="#A5C9AF" />
          <StatCard icon={HardDrive} label="Evidence Items" value={stats.totalEvidence} color="#75B798" />
          <StatCard icon={AlertTriangle} label="Tampered Evidence" value={stats.tamperedEvidence} color="#D58A80"
            sub={stats.tamperedEvidence > 0 ? '⚠ Requires attention' : '✓ All clear'} />
        </div>
      )}

      {hasRole('ADMIN') && stats && (
        <div className="grid grid-cols-3 gap-4">
          {[{ value:stats.pendingEvidence, label:'Pending Verification', color:'#C7AA6D' }, { value:stats.verifiedEvidence, label:'Verified', color:'#75B798' }, { value:stats.tamperedEvidence, label:'Tampered', color:'#D58A80' }]
            .map(({ value, label, color }) => (
            <div key={label} className="glass-card p-4 text-center">
              <div className="text-2xl font-display font-bold mb-1" style={{ color }}>{value}</div>
              <div className="text-xs text-slate-500 uppercase tracking-wider font-mono">{label}</div>
              <div className="mt-2 h-1 rounded-full" style={{ background:`${color}30` }}>
                <div className="h-full rounded-full" style={{ background:color, width:`${Math.min(100,(value/(stats.totalEvidence||1))*100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card">
          <div className="flex items-center justify-between p-5 pb-0">
            <h2 className="font-display font-bold text-white text-lg">Recent Cases</h2>
            <Link to="/cases" className="text-xs text-emerald-400 hover:text-emerald-300 font-mono flex items-center gap-1">View All <Eye size={12} /></Link>
          </div>
          <div className="p-5">
            {loading ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-14 rounded-lg animate-pulse" style={{ background:'rgba(255,255,255,0.04)' }} />)}</div>
            ) : recentCases.length === 0 ? (
              <div className="text-center py-8 text-slate-600">
                <FolderOpen size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">No cases found</p>
                {hasRole('ADMIN','POLICE') && <Link to="/cases" className="text-emerald-400 text-xs hover:text-emerald-300 mt-1 inline-block">Create your first case →</Link>}
              </div>
            ) : (
              <div className="space-y-2">
                {recentCases.map(c => {
                  const sc = { OPEN:'#79AC8B', UNDER_INVESTIGATION:'#C7AA6D', CLOSED:'#75B798', ARCHIVED:'#91A99B' };
                  const pc = { CRITICAL:'#D58A80', HIGH:'#ff6b35', MEDIUM:'#C7AA6D', LOW:'#75B798' };
                  return (
                    <Link key={c._id} to={`/cases/${c._id}`} className="flex items-center gap-4 p-3 rounded-lg transition-all hover:bg-white/5 group">
                      <div className="w-1 h-10 rounded-full flex-shrink-0" style={{ background:pc[c.priority] }} />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-white text-sm truncate group-hover:text-emerald-400">{c.title}</div>
                        <div className="text-xs text-slate-500 font-mono">{c.caseNumber} • {c.category}</div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="text-xs px-2 py-0.5 rounded font-mono" style={{ color:sc[c.status], background:`${sc[c.status]}15`, border:`1px solid ${sc[c.status]}30` }}>{c.status.replace('_',' ')}</span>
                        <div className="text-xs text-slate-600 mt-1">{c.evidenceCount} evidence</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="glass-card p-5">
            <h3 className="font-display font-bold text-white mb-4 flex items-center gap-2"><Shield size={16} style={{ color:roleColor }} /> Your Permissions</h3>
            <div className="space-y-2 text-xs font-mono">
              {[
                { label:'Create Cases', allowed:hasRole('ADMIN','POLICE') },
                { label:'Upload Evidence', allowed:hasRole('ADMIN','POLICE') },
                { label:'Verify Evidence', allowed:hasRole('ADMIN','FORENSIC') },
                { label:'Blockchain Explorer', allowed:hasRole('ADMIN','AUDITOR','FORENSIC') },
                { label:'View Audit Logs', allowed:hasRole('ADMIN','AUDITOR') },
                { label:'Manage Users', allowed:hasRole('ADMIN') },
              ].map(({ label, allowed }) => (
                <div key={label} className="flex items-center justify-between py-1.5 border-b border-white/5">
                  <span className="text-slate-400">{label}</span>
                  <span style={{ color:allowed ? '#75B798' : '#D58A80' }}>{allowed ? '✓ ALLOWED' : '✗ DENIED'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="font-display font-bold text-white mb-3 text-sm">Quick Actions</h3>
            <div className="space-y-2">
              {[
                { to:'/blockchain', label:'⛓ Blockchain Explorer', color:'#A5C9AF', show:hasRole('ADMIN','AUDITOR','FORENSIC') },
                { to:'/cases', label:'📁 View All Cases', color:'#79AC8B', show:true },
                { to:'/audit', label:'📋 Audit Logs', color:'#C7AA6D', show:hasRole('ADMIN','AUDITOR') },
              ].filter(x => x.show).map(({ to, label, color }) => (
                <Link key={to} to={to} className="flex items-center justify-between p-2.5 rounded-lg text-xs font-mono transition-all hover:bg-white/5" style={{ border:`1px solid ${color}18`, color }}>
                  {label} <ExternalLink size={11} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
