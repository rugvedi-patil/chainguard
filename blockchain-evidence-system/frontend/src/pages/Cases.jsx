import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { FolderOpen, Plus, Search, Clock, CheckCircle, AlertTriangle, Cpu, Shield } from 'lucide-react';

const PRIORITY_COLOR = { CRITICAL:'#D58A80', HIGH:'#ff6b35', MEDIUM:'#C7AA6D', LOW:'#75B798' };
const STATUS_COLOR   = { OPEN:'#79AC8B', UNDER_INVESTIGATION:'#C7AA6D', CLOSED:'#75B798', ARCHIVED:'#91A99B' };

const CreateCaseModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({ title:'', description:'', incidentDate:'', location:'', priority:'MEDIUM', category:'OTHER' });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault(); setLoading(true); setError('');
    try { const res = await axios.post('/cases', form); onCreated(res.data.case); onClose(); }
    catch (err) { setError(err.response?.data?.error || 'Failed to create case'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="glass-card w-full max-w-lg p-6 animate-slideUp">
        <h2 className="font-display font-bold text-xl text-white mb-5 flex items-center gap-2">
          <Plus size={20} className="text-emerald-400" /> Create New Case
        </h2>
        {error && <div className="mb-4 p-3 rounded-lg text-sm text-red-400" style={{ background:'rgba(213,138,128,0.1)', border:'1px solid rgba(213,138,128,0.3)' }}>{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Case Title *</label>
            <input type="text" value={form.title} onChange={set('title')} required placeholder="Downtown Bank Robbery" className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Priority</label>
              <select value={form.priority} onChange={set('priority')} className="input-field">
                {['LOW','MEDIUM','HIGH','CRITICAL'].map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Category</label>
              <select value={form.category} onChange={set('category')} className="input-field">
                {['HOMICIDE','ROBBERY','FRAUD','CYBERCRIME','ASSAULT','DRUG','OTHER'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Incident Date *</label>
              <input type="date" value={form.incidentDate} onChange={set('incidentDate')} required className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Location</label>
              <input type="text" value={form.location} onChange={set('location')} placeholder="City, Address" className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Description</label>
            <textarea value={form.description} onChange={set('description')} rows={3} placeholder="Case description..." className="input-field resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
              {loading ? <><div className="spinner" /> Creating...</> : 'Create Case'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function Cases() {
  const { hasRole } = useAuth();
  const [cases,        setCases]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreate,   setShowCreate]   = useState(false);
  const [total,        setTotal]        = useState(0);
  const [chainStats,   setChainStats]   = useState({ total:0, verified:0, tampered:0, onChain:0 });

  const loadCases = async () => {
    setLoading(true);
    try {
      const params = { limit:50 };
      if (statusFilter) params.status = statusFilter;
      const res = await axios.get('/cases', { params });
      const caseList = res.data.cases || [];
      setCases(caseList);
      setTotal(res.data.total || 0);

      // aggregate blockchain stats from all cases
      let verified=0, tampered=0, onChain=0, totalEv=0;
      caseList.forEach(c => {
        totalEv += c.evidenceCount || 0;
      });
      // get summary from admin stats if available
      try {
        const stats = await axios.get('/admin/dashboard-stats');
        verified  = stats.data.verifiedEvidence  || 0;
        tampered  = stats.data.tamperedEvidence  || 0;
        onChain   = stats.data.totalEvidence     || 0;
      } catch {}
      setChainStats({ total: totalEv, verified, tampered, onChain });
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadCases(); }, [statusFilter]);

  const filtered = cases.filter(c =>
    !search || c.title.toLowerCase().includes(search.toLowerCase()) || c.caseNumber?.includes(search)
  );

  return (
    <div className="space-y-5 animate-fadeIn">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <FolderOpen size={24} className="text-emerald-400" /> Case Files
          </h1>
          <p className="text-slate-500 text-sm mt-1">{total} total cases</p>
        </div>
        {hasRole('ADMIN','POLICE') && (
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> New Case
          </button>
        )}
      </div>

      {/* ── BLOCKCHAIN STATS BAR ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: FolderOpen,    label:'Total Cases',      value: total,                color:'#79AC8B' },
          { icon: Cpu,           label:'Evidence On-Chain', value: chainStats.onChain,  color:'#A5C9AF' },
          { icon: CheckCircle,   label:'Verified',         value: chainStats.verified,  color:'#75B798' },
          { icon: AlertTriangle, label:'Tampered',         value: chainStats.tampered,  color:'#D58A80' },
        ].map(({ icon:Icon, label, value, color }) => (
          <div key={label} className="rounded-xl p-3 flex items-center gap-3"
            style={{ background:`${color}08`, border:`1px solid ${color}20` }}>
            <div className="p-2 rounded-lg flex-shrink-0" style={{ background:`${color}15` }}>
              <Icon size={15} style={{ color }} />
            </div>
            <div>
              <div className="font-display font-bold text-lg leading-none" style={{ color }}>{value ?? '—'}</div>
              <div className="text-xs font-mono text-slate-600 mt-0.5">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search cases..." className="input-field pl-9 text-sm" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input-field text-sm w-auto">
          <option value="">All Status</option>
          {['OPEN','UNDER_INVESTIGATION','CLOSED','ARCHIVED'].map(s => (
            <option key={s} value={s}>{s.replace('_',' ')}</option>
          ))}
        </select>
      </div>

      {/* Cases grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="glass-card p-5 h-40 animate-pulse" style={{ background:'rgba(255,255,255,0.03)' }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <FolderOpen size={40} className="mx-auto mb-3 text-slate-700" />
          <p className="text-slate-500">No cases found</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(c => {
            const sc = STATUS_COLOR[c.status] || '#91A99B';
            const pc = PRIORITY_COLOR[c.priority] || '#91A99B';
            return (
              <Link key={c._id} to={`/cases/${c._id}`} className="glass-card glass-card-hover p-5 block group">

                {/* title + priority dot */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-white truncate mb-0.5 group-hover:text-emerald-400 transition-colors">{c.title}</h3>
                    <span className="text-xs font-mono text-slate-600">{c.caseNumber}</span>
                  </div>
                  <div className="w-2 h-2 rounded-full ml-2 mt-1.5 flex-shrink-0"
                    style={{ background:pc, boxShadow:`0 0 6px ${pc}` }} />
                </div>

                {/* status + category */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs px-2 py-0.5 rounded font-mono"
                    style={{ color:sc, background:`${sc}15`, border:`1px solid ${sc}30` }}>
                    {c.status?.replace('_',' ')}
                  </span>
                  <span className="text-xs text-slate-600 font-mono">{c.category}</span>
                </div>

                {/* blockchain evidence mini-bar */}
                <div className="mb-3 p-2 rounded-lg" style={{ background:'rgba(0,0,0,0.25)', border:'1px solid rgba(165,201,175,0.1)' }}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1 text-xs font-mono">
                      <Cpu size={10} style={{ color:'#A5C9AF' }} />
                      <span className="text-emerald-500">{c.evidenceCount || 0} evidence on-chain</span>
                    </div>
                    {c.evidenceCount > 0 && (
                      <div className="flex items-center gap-1 text-xs font-mono">
                        <Shield size={9} className="text-green-500" />
                        <span className="text-green-600">secured</span>
                      </div>
                    )}
                  </div>
                  {/* progress bar */}
                  <div className="h-1 rounded-full" style={{ background:'rgba(165,201,175,0.1)' }}>
                    <div className="h-full rounded-full transition-all"
                      style={{ background:'linear-gradient(90deg,#A5C9AF,#79AC8B)', width: c.evidenceCount > 0 ? '100%' : '0%' }} />
                  </div>
                </div>

                {/* date */}
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="flex items-center gap-1">
                    <Clock size={10} /> {new Date(c.incidentDate).toLocaleDateString()}
                  </span>
                  {c.assignedOfficer && <span className="truncate ml-2">{c.assignedOfficer.name}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {showCreate && <CreateCaseModal onClose={() => setShowCreate(false)} onCreated={c => setCases(prev => [c, ...prev])} />}
    </div>
  );
}
