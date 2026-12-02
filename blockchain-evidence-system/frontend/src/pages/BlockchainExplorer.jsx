import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Cpu, Hash, ExternalLink, Clock, Copy, CheckCircle,
  RefreshCw, Shield, Zap, Globe, AlertTriangle, Activity,
  Link as LinkIcon, Box, Database
} from 'lucide-react';

const CopyBtn = ({ value }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="text-slate-600 hover:text-emerald-400 transition-colors flex-shrink-0" title="Copy">
      {copied ? <CheckCircle size={11} className="text-green-400" /> : <Copy size={11} />}
    </button>
  );
};

const truncate = (str, start = 10, end = 8) =>
  str ? `${str.slice(0, start)}...${str.slice(-end)}` : '—';

const BlockTile = ({ event, index }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      className="rounded-xl transition-all cursor-pointer"
      style={{
        background: expanded ? 'rgba(165,201,175,0.06)' : 'rgba(16,37,27,0.88)',
        border: `1px solid ${expanded ? 'rgba(165,201,175,0.35)' : 'rgba(255,255,255,0.07)'}`,
        backdropFilter: 'blur(12px)'
      }}
      onClick={() => setExpanded(e => !e)}
    >
      {/* collapsed row */}
      <div className="flex items-center gap-3 p-4">
        {/* block icon */}
        <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(165,201,175,0.1)', border: '1px solid rgba(165,201,175,0.25)' }}>
          <Box size={18} style={{ color: '#A5C9AF' }} />
        </div>

        {/* tx hash */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-mono text-emerald-400 font-bold">TX #{index + 1}</span>
            <span className="text-xs px-1.5 py-0.5 rounded font-mono"
              style={{ background: 'rgba(117,183,152,0.08)', border: '1px solid rgba(117,183,152,0.2)', color: '#75B798' }}>
              CONFIRMED
            </span>
          </div>
          <div className="text-xs font-mono text-slate-400 truncate">
            {event.txHash ? truncate(event.txHash, 16, 12) : 'N/A'}
          </div>
        </div>

        {/* block + time */}
        <div className="text-right flex-shrink-0">
          <div className="text-xs font-mono text-emerald-500">Block #{event.blockNumber}</div>
          <div className="text-xs text-slate-600 font-mono mt-0.5">
            {event.timestamp ? new Date(event.timestamp * 1000).toLocaleDateString() : '—'}
          </div>
        </div>

        <span className="text-slate-600 text-xs ml-1">{expanded ? '▲' : '▼'}</span>
      </div>

      {/* expanded detail */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t" style={{ borderColor: 'rgba(165,201,175,0.1)' }}>
          <div className="pt-3 grid gap-2">
            {[
              { label: 'TRANSACTION HASH', value: event.txHash, color: '#A5C9AF' },
              { label: 'EVIDENCE ID', value: event.evidenceId, color: '#ff8c00' },
              { label: 'SHA-256 FILE HASH', value: event.fileHash, color: '#C7AA6D' },
              { label: 'IPFS CID', value: event.ipfsCID, color: '#79AC8B' },
              { label: 'UPLOADER WALLET', value: event.uploader, color: '#75B798' },
            ].map(({ label, value, color }) => (
              <div key={label} className="p-2.5 rounded-lg" style={{ background: 'rgba(0,0,0,0.3)', border: `1px solid ${color}18` }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono uppercase tracking-widest" style={{ color }}>{label}</span>
                  {value && <CopyBtn value={value} />}
                </div>
                <div className="text-xs font-mono break-all text-slate-300">{value || '—'}</div>
              </div>
            ))}

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-lg" style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="text-xs font-mono text-slate-600 mb-1">BLOCK NUMBER</div>
                <div className="text-sm font-mono font-bold text-emerald-400">#{event.blockNumber || '—'}</div>
              </div>
              <div className="p-2.5 rounded-lg" style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="text-xs font-mono text-slate-600 mb-1">TIMESTAMP</div>
                <div className="text-xs font-mono text-slate-300">
                  {event.timestamp ? new Date(event.timestamp * 1000).toLocaleString() : '—'}
                </div>
              </div>
            </div>


            {event.txHash && (
              <a
                href={`https://sepolia.etherscan.io/tx/${event.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="flex items-center gap-2 text-sm text-emerald-400 py-2"
              >
                <ExternalLink size={14} />
                View transaction on Etherscan
              </a>
            )}

            {/* immutability note */}
            <div className="p-2.5 rounded-lg flex items-start gap-2"
              style={{ background: 'rgba(117,183,152,0.04)', border: '1px solid rgba(117,183,152,0.15)' }}>
              <Shield size={13} className="text-green-400 flex-shrink-0 mt-0.5" />
              <span className="text-xs font-mono text-green-600">
                This record is anchored to the Ethereum blockchain for independent verification.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function BlockchainExplorer() {
  const { hasRole } = useAuth();
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState('transactions'); // 'transactions' | 'logs'
  const [contractAddr] = useState(import.meta.env.VITE_CONTRACT_ADDRESS || '0x5FbDB2315678afecb367f032d93F642f64180aa3');

  const load = async (showRefresh = false) => {
    setError('');
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [evRes, logRes] = await Promise.all([
        axios.get('/audit/blockchain'),
        (hasRole('ADMIN') || hasRole('AUDITOR'))
          ? axios.get('/audit/logs?limit=20')
          : Promise.resolve({ data: { logs: [] } }),
      ]);
      setEvents(evRes.data.events || []);
      setAuditLogs(logRes.data.logs || []);
    } catch (err) {
      setError('Unable to retrieve transaction history. Please refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const severityColor = { LOW: '#91A99B', MEDIUM: '#79AC8B', HIGH: '#C7AA6D', CRITICAL: '#D58A80' };

  return (
    <div className="space-y-6 animate-fadeIn">
      {error && (
        <div role="alert" className="p-4 rounded-lg border border-red-900 text-red-400">
          {error}
        </div>
      )}


      {/* Header */}
      <div className="glass-card p-6"
        style={{ background: 'linear-gradient(135deg,rgba(165,201,175,0.07),rgba(121,172,139,0.03))', border: '1px solid rgba(165,201,175,0.2)' }}>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Cpu size={22} style={{ color: '#A5C9AF' }} />
              <h1 className="text-2xl font-display font-bold text-white">Blockchain Explorer</h1>
            </div>
            <p className="text-sm text-slate-500 font-mono">On-chain evidence transactions in your authorized workspace</p>
          </div>
          <button onClick={() => load(true)} disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-mono transition-all"
            style={{ background: 'rgba(165,201,175,0.08)', border: '1px solid rgba(165,201,175,0.25)', color: '#A5C9AF' }}>
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Network stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { icon: Activity, label: 'Network', value: 'Ethereum Sepolia', color: '#75B798', sub: 'Chain ID: 11155111' },
          { icon: Box, label: 'Transactions', value: events.length, color: '#A5C9AF', sub: 'Evidence stored' },
          { icon: Globe, label: 'Storage', value: 'IPFS / Pinata', color: '#79AC8B', sub: 'Decentralized' },
          { icon: Shield, label: 'Hash Algorithm', value: 'SHA-256', color: '#C7AA6D', sub: 'Tamper-evident' },
        ].map(({ icon: Icon, label, value, color, sub }) => (
          <div key={label} className="glass-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Icon size={14} style={{ color }} />
              <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">{label}</span>
            </div>
            <div className="text-lg font-display font-bold" style={{ color }}>{value}</div>
            <div className="text-xs text-slate-600 font-mono mt-0.5">{sub}</div>
          </div>
        ))}
      </div>

      {/* Contract address bar */}
      <div className="p-4 rounded-xl flex items-center gap-3 flex-wrap"
        style={{ background: 'rgba(165,201,175,0.04)', border: '1px solid rgba(165,201,175,0.15)' }}>
        <LinkIcon size={14} style={{ color: '#A5C9AF' }} />
        <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">Smart Contract:</span>
        <span className="text-xs font-mono text-emerald-300 flex-1 break-all">{contractAddr}</span>
        <CopyBtn value={contractAddr} />
        <span className="text-xs font-mono px-2 py-0.5 rounded"
          style={{ background: 'rgba(117,183,152,0.08)', color: '#75B798', border: '1px solid rgba(117,183,152,0.2)' }}>
          EvidenceStorage.sol
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {[
          { key: 'transactions', label: '⛓ On-Chain Transactions', count: events.length },
          { key: 'logs', label: '📋 System Audit Logs', count: auditLogs.length },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className="px-4 py-2 rounded-lg text-sm font-mono transition-all flex items-center gap-2"
            style={{
              background: tab === t.key ? 'rgba(165,201,175,0.12)' : 'transparent',
              color: tab === t.key ? '#A5C9AF' : '#91A99B',
              border: tab === t.key ? '1px solid rgba(165,201,175,0.25)' : '1px solid transparent'
            }}>
            {t.label}
            <span className="text-xs px-1.5 py-0.5 rounded-full"
              style={{ background: tab === t.key ? 'rgba(165,201,175,0.2)' : 'rgba(255,255,255,0.05)' }}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Blockchain Transactions */}
      {tab === 'transactions' && (
        <div className="space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="spinner mx-auto mb-3" style={{ width: 32, height: 32 }} />
                <p className="text-slate-600 text-xs font-mono">Querying blockchain...</p>
              </div>
            </div>
          ) : events.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Cpu size={40} className="mx-auto mb-4 text-slate-700" />
              <p className="text-slate-500 text-sm font-mono">No on-chain transactions found</p>
              <p className="text-slate-700 text-xs font-mono mt-2">
                Upload evidence to see blockchain transactions here
              </p>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-600 font-mono px-1">
                Click any transaction to expand full details
              </p>
              {[...events].reverse().map((event, i) => (
                <BlockTile key={i} event={event} index={events.length - 1 - i} />
              ))}
            </>
          )}
        </div>
      )}

      {/* Audit Logs */}
      {tab === 'logs' && (
        <div className="glass-card overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="spinner" style={{ width: 28, height: 28 }} />
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="p-10 text-center text-slate-600 text-sm font-mono">No audit logs found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr style={{ background: 'rgba(0,0,0,0.3)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {['Timestamp', 'Action', 'User', 'Role', 'Severity', 'IP'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log, i) => (
                    <tr key={log._id || i}
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                      className="hover:bg-white/3 transition-colors">
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded text-xs"
                          style={{ background: 'rgba(165,201,175,0.08)', color: '#A5C9AF', border: '1px solid rgba(165,201,175,0.18)' }}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">{log.performedByEmail || '—'}</td>
                      <td className="px-4 py-2.5">
                        <span style={{ color: { ADMIN: '#D58A80', POLICE: '#79AC8B', FORENSIC: '#75B798', AUDITOR: '#C7AA6D' }[log.performedByRole] || '#91A99B' }}>
                          {log.performedByRole || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded text-xs font-bold"
                          style={{ color: severityColor[log.severity] || '#91A99B', background: `${severityColor[log.severity] || '#91A99B'}12` }}>
                          {log.severity || 'LOW'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{log.ipAddress || '—'}</td>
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
