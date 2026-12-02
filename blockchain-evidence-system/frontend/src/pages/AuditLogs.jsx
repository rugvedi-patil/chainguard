import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ClipboardList, Search, Filter, Shield, RefreshCw, Link as LinkIcon } from 'lucide-react';

const SEVERITY_COLOR = { LOW: '#64748b', MEDIUM: '#1e90ff', HIGH: '#ffcc00', CRITICAL: '#ff3366' };
const ACTION_ICONS = {
  EVIDENCE_UPLOAD: '📤', EVIDENCE_VERIFY: '🔍', EVIDENCE_ACCESS: '👁',
  CASE_CREATE: '📁', CASE_UPDATE: '✏️', CASE_VIEW: '📋',
  USER_LOGIN: '🔐', WALLET_LOGIN: '🦊', USER_REGISTER: '👤',
  ROLE_ASSIGN: '🛡', BLOCKCHAIN_STORE: '⛓', BLOCKCHAIN_VERIFY: '✅',
  ADMIN_ACTION: '⚙️', USER_DEACTIVATE: '🚫', INTEGRITY_CHECK: '🔎'
};

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [blockchainEvents, setBlockchainEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('logs'); // 'logs' | 'blockchain'
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [stats, setStats] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (severityFilter) params.severity = severityFilter;
      if (actionFilter) params.action = actionFilter;

      const [logsRes, statsRes] = await Promise.all([
        axios.get('/audit/logs', { params }),
        axios.get('/audit/stats')
      ]);
      setLogs(logsRes.data.logs || []);
      setStats(statsRes.data);

      if (tab === 'blockchain') {
        const bcRes = await axios.get('/audit/blockchain');
        setBlockchainEvents(bcRes.data.events || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [severityFilter, actionFilter, tab]);

  const filtered = logs.filter(l =>
    !search ||
    l.action?.toLowerCase().includes(search.toLowerCase()) ||
    l.performedByEmail?.toLowerCase().includes(search.toLowerCase()) ||
    l.performedByRole?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <ClipboardList size={24} className="text-blue-400" />
            Audit Logs
          </h1>
          <p className="text-slate-500 text-sm mt-1">Complete audit trail of all system actions</p>
        </div>
        <button onClick={loadData} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Events', value: stats.total, color: '#1e90ff' },
            { label: 'Critical Events', value: stats.critical, color: '#ff3366' },
            { label: 'Evidence Actions', value: stats.byResource?.find(r => r._id === 'EVIDENCE')?.count || 0, color: '#00ff88' },
            { label: 'Blockchain Ops', value: stats.byAction?.filter(a => a._id?.includes('BLOCKCHAIN')).reduce((s, a) => s + a.count, 0) || 0, color: '#ffcc00' }
          ].map(({ label, value, color }) => (
            <div key={label} className="glass-card p-4">
              <div className="text-2xl font-display font-bold" style={{ color }}>{value}</div>
              <div className="text-xs text-slate-500 font-mono mt-1">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex rounded-lg p-1 w-fit" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(30,144,255,0.15)' }}>
        {[['logs', ClipboardList, 'Audit Logs'], ['blockchain', LinkIcon, 'Blockchain Events']].map(([key, Icon, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-display font-medium transition-all ${tab === key ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'logs' && (
        <>
          {/* Filters */}
          <div className="glass-card p-4 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search logs..." className="input-field pl-9 text-sm" />
            </div>
            <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)} className="input-field text-sm w-auto">
              <option value="">All Severity</option>
              {['LOW','MEDIUM','HIGH','CRITICAL'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Logs table */}
          <div className="glass-card overflow-hidden">
            {loading ? (
              <div className="p-8 text-center"><div className="spinner mx-auto" /></div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center text-slate-600">No audit logs found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>User</th>
                      <th>Role</th>
                      <th>Resource</th>
                      <th>Severity</th>
                      <th>Status</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(log => (
                      <tr key={log._id}>
                        <td>
                          <span className="font-mono text-xs flex items-center gap-1.5">
                            <span>{ACTION_ICONS[log.action] || '•'}</span>
                            <span className="text-blue-400">{log.action}</span>
                          </span>
                        </td>
                        <td className="text-xs">{log.performedByEmail || log.walletAddress?.slice(0, 12) || '—'}</td>
                        <td>
                          {log.performedByRole && (
                            <span className={`text-xs px-1.5 py-0.5 rounded font-mono role-${log.performedByRole?.toLowerCase()}`}>
                              {log.performedByRole}
                            </span>
                          )}
                        </td>
                        <td className="text-xs font-mono text-slate-500">{log.targetResource || '—'}</td>
                        <td>
                          <span className="text-xs font-mono" style={{ color: SEVERITY_COLOR[log.severity] }}>
                            {log.severity}
                          </span>
                        </td>
                        <td>
                          <span className={`text-xs font-mono ${log.status === 'SUCCESS' ? 'text-green-400' : 'text-red-400'}`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="text-xs text-slate-600 font-mono whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {tab === 'blockchain' && (
        <div className="glass-card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center"><div className="spinner mx-auto" /></div>
          ) : blockchainEvents.length === 0 ? (
            <div className="p-10 text-center text-slate-600">
              <Shield size={32} className="mx-auto mb-2 opacity-50" />
              <p>No blockchain events found</p>
              <p className="text-xs mt-1">Events appear after evidence is uploaded to the blockchain</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Evidence ID</th>
                    <th>File Hash</th>
                    <th>IPFS CID</th>
                    <th>Uploader</th>
                    <th>Block</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {blockchainEvents.map((ev, i) => (
                    <tr key={i}>
                      <td className="font-mono text-xs text-blue-400">{ev.evidenceId?.slice(0, 20)}...</td>
                      <td><div className="hash-display text-xs truncate max-w-32">{ev.fileHash}</div></td>
                      <td><div className="hash-display text-xs truncate max-w-24">{ev.ipfsCID}</div></td>
                      <td className="font-mono text-xs">{ev.uploader?.slice(0, 10)}...</td>
                      <td className="font-mono text-xs text-green-400">{ev.blockNumber}</td>
                      <td className="text-xs text-slate-600 font-mono">{new Date(ev.timestamp * 1000).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
