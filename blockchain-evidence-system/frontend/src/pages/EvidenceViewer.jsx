import ExaminationPanel from '../components/ExaminationPanel';
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft, Shield, Hash, ExternalLink, Clock, User,
  CheckCircle, AlertTriangle, XCircle, Link as LinkIcon,
  Copy, Cpu, Globe, Database, Loader
} from 'lucide-react';
import TamperSimulator from '../components/TamperSimulator';

const STATUS_MAP = {
  VERIFIED: { icon: CheckCircle, color: '#75B798', label: 'VERIFIED — Hash matches blockchain record' },
  PENDING:  { icon: Clock,       color: '#C7AA6D', label: 'PENDING — Awaiting forensic verification' },
  TAMPERED: { icon: AlertTriangle, color: '#D58A80', label: 'TAMPERED — Hash mismatch detected!' },
  FAILED:   { icon: XCircle,     color: '#ff6b35', label: 'FAILED — Blockchain verification error' },
};

const CopyBtn = ({ value }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="text-slate-600 hover:text-emerald-400 transition-colors" title="Copy">
      {copied ? <CheckCircle size={11} className="text-green-400" /> : <Copy size={11} />}
    </button>
  );
};

const HashField = ({ label, value, color = '#A5C9AF' }) => value ? (
  <div className="p-3 rounded-lg" style={{ background: 'rgba(0,0,0,0.3)', border: `1px solid ${color}1a` }}>
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-xs font-mono uppercase tracking-widest" style={{ color }}>{label}</span>
      <CopyBtn value={value} />
    </div>
    <div className="text-xs font-mono break-all text-slate-300">{value}</div>
  </div>
) : null;

const ACTION_STYLES = {
  UPLOADED:    { color: '#79AC8B', icon: '📤', label: 'UPLOADED TO SYSTEM' },
  ACCESSED:    { color: '#C7AA6D', icon: '👁', label: 'ACCESSED' },
  VERIFIED:    { color: '#75B798', icon: '✅', label: 'INTEGRITY VERIFIED' },
  TRANSFERRED: { color: '#A5C9AF', icon: '🔄', label: 'TRANSFERRED' },
  FLAGGED:     { color: '#D58A80', icon: '🚩', label: 'FLAGGED' },
};

const CustodyItem = ({ event, index, isLast }) => {
  const style = ACTION_STYLES[event.action] || { color: '#91A99B', icon: '•', label: event.action };
  return (
    <div className="flex gap-3">
      {/* chain line + block icon */}
      <div className="flex flex-col items-center flex-shrink-0">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center text-base font-bold"
          style={{ background: `${style.color}12`, border: `2px solid ${style.color}40` }}>
          {style.icon}
        </div>
        {!isLast && <div className="w-px flex-1 mt-1 mb-1" style={{ background: `linear-gradient(${style.color}60, transparent)` }} />}
      </div>

      {/* block content */}
      <div className={`pb-4 flex-1 min-w-0 ${isLast ? '' : ''}`}>
        <div className="rounded-xl p-3" style={{ background: 'rgba(0,0,0,0.3)', border: `1px solid ${style.color}20` }}>
          {/* header row */}
          <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
            <span className="text-xs font-mono font-bold" style={{ color: style.color }}>{style.label}</span>
            <span className="text-xs text-slate-600 font-mono">{new Date(event.timestamp).toLocaleString()}</span>
          </div>

          {/* actor */}
          {event.performedBy && (
            <div className="flex items-center gap-1.5 mb-1.5 text-xs font-mono text-slate-400">
              <User size={10} /> {event.performedBy?.name || 'System'}
              {event.walletAddress && (
                <span className="text-emerald-600 ml-2">{event.walletAddress.slice(0,8)}...{event.walletAddress.slice(-4)}</span>
              )}
            </div>
          )}

          {event.notes && <div className="text-xs text-slate-500 mb-1.5">{event.notes}</div>}

          {/* tx hash if present */}
          {event.txHash && (
            <div className="flex items-center gap-1.5 mt-2 p-1.5 rounded text-xs font-mono"
              style={{ background: 'rgba(165,201,175,0.05)', border: '1px solid rgba(165,201,175,0.15)' }}>
              <Cpu size={10} style={{ color:'#A5C9AF' }} />
              <span className="text-emerald-500">TX:</span>
              <span className="text-slate-400 truncate">{event.txHash}</span>
            </div>
          )}

          {/* block number badge */}
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs font-mono px-1.5 py-0.5 rounded"
              style={{ background:`${style.color}08`, color: style.color, border:`1px solid ${style.color}20` }}>
              Block #{index + 1}
            </span>
            <span className="text-xs font-mono text-slate-700">Immutable record</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function EvidenceViewer() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const [evidence, setEvidence] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null); // {integrityCheck, blockchainData}
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`/evidence/${id}`)
      .then(r => setEvidence(r.data.evidence))
      .catch(e => setError(e.response?.data?.error || 'Evidence not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleVerify = async () => {
    setVerifying(true);
    try {
      const res = await axios.post(`/evidence/verify/${id}`);
      setEvidence(res.data.evidence);
      setVerifyResult({ integrityCheck: res.data.integrityCheck, blockchainData: res.data.blockchainData });
    } catch (err) {
      alert(err.response?.data?.error || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="spinner" style={{ width: 28, height: 28 }} /></div>;
  if (error) return <div className="glass-card p-8 text-center text-red-400">{error}</div>;
  if (!evidence) return null;

  const status = STATUS_MAP[evidence.verificationStatus] || STATUS_MAP.PENDING;
  const StatusIcon = status.icon;

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fadeIn">
      <Link to={`/cases/${evidence.caseId?._id || evidence.caseId}`}
        className="inline-flex items-center gap-2 text-slate-500 hover:text-white text-sm">
        <ArrowLeft size={15} /> Back to Case
      </Link>
      <ExaminationPanel evidenceId={id} />


      {/* Header */}
      <div className="glass-card p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs font-mono text-slate-600 mb-1">{evidence.evidenceId}</p>
            <h1 className="text-xl font-display font-bold text-white">{evidence.originalName}</h1>
            <p className="text-sm text-slate-500 mt-1">{evidence.evidenceType} • {(evidence.fileSize / 1024 / 1024).toFixed(2)} MB • {evidence.fileType}</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg"
            style={{ background: `${status.color}12`, border: `1px solid ${status.color}35` }}>
            <StatusIcon size={14} style={{ color: status.color }} />
            <span className="text-sm font-mono font-bold" style={{ color: status.color }}>{evidence.verificationStatus}</span>
          </div>
        </div>
        <div className="mt-4 p-3 rounded-lg text-xs"
          style={{ background: `${status.color}08`, border: `1px solid ${status.color}25`, color: status.color }}>
          <StatusIcon size={12} className="inline mr-1.5" />{status.label}
        </div>
      </div>

      {/* Verification result — shows AFTER verify is clicked */}
      {verifyResult && (
        <div className="glass-card p-5" style={{
          border: `2px solid ${verifyResult.integrityCheck === 'VERIFIED' ? 'rgba(117,183,152,0.5)' : 'rgba(213,138,128,0.5)'}`,
          background: verifyResult.integrityCheck === 'VERIFIED' ? 'rgba(117,183,152,0.04)' : 'rgba(213,138,128,0.04)'
        }}>
          <div className="flex items-center gap-2 mb-4">
            {verifyResult.integrityCheck === 'VERIFIED'
              ? <CheckCircle size={18} className="text-green-400" />
              : <AlertTriangle size={18} className="text-red-400" />}
            <h3 className="font-display font-bold text-white">
              {verifyResult.integrityCheck === 'VERIFIED' ? '✅ Integrity Verified — Evidence Intact' : '🚨 TAMPERED — Hash Mismatch Detected'}
            </h3>
          </div>

          {/* side-by-side hash comparison */}
          <div className="grid md:grid-cols-2 gap-3 mb-3">
            <div className="p-3 rounded-lg" style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(117,183,152,0.2)' }}>
              <div className="text-xs font-mono text-green-500 mb-2">⛓ HASH ON BLOCKCHAIN (immutable)</div>
              <div className="text-xs font-mono break-all text-slate-300">
                {verifyResult.blockchainData?.fileHash || evidence.fileHash}
              </div>
            </div>
            <div className="p-3 rounded-lg" style={{
              background: 'rgba(0,0,0,0.3)',
              border: `1px solid ${verifyResult.integrityCheck === 'VERIFIED' ? 'rgba(117,183,152,0.2)' : 'rgba(213,138,128,0.3)'}`
            }}>
              <div className="text-xs font-mono mb-2"
                style={{ color: verifyResult.integrityCheck === 'VERIFIED' ? '#79AC8B' : '#D58A80' }}>
                {verifyResult.integrityCheck === 'VERIFIED' ? '✓ HASH IN DATABASE (matches)' : '✗ HASH IN DATABASE (MISMATCH)'}
              </div>
              <div className="text-xs font-mono break-all text-slate-300">{evidence.fileHash}</div>
            </div>
          </div>

          <div className="text-xs font-mono p-2 rounded"
            style={{ background: 'rgba(0,0,0,0.2)', color: verifyResult.integrityCheck === 'VERIFIED' ? '#79AC8B' : '#D58A80' }}>
            {verifyResult.integrityCheck === 'VERIFIED'
              ? 'Evidence matches the recorded integrity references.'
              : '→ Hashes DO NOT match. File has been modified after upload. Evidence may be compromised.'}
          </div>

          {verifyResult.blockchainData && (
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="p-2 rounded" style={{ background: 'rgba(0,0,0,0.2)' }}>
                <span className="text-slate-600">Uploader wallet: </span>
                <span className="text-emerald-600">{verifyResult.blockchainData.uploader?.slice(0,12)}...</span>
              </div>
              <div className="p-2 rounded" style={{ background: 'rgba(0,0,0,0.2)' }}>
                <span className="text-slate-600">Stored at: </span>
                <span className="text-emerald-600">{verifyResult.blockchainData.timestamp ? new Date(verifyResult.blockchainData.timestamp * 1000).toLocaleString() : '—'}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Blockchain + IPFS proof */}
      <div className="glass-card p-5 space-y-3">
        <h2 className="font-display font-bold text-white text-sm flex items-center gap-2">
          <Hash size={15} className="text-yellow-400" /> Cryptographic Proof
        </h2>
        <HashField label="SHA-256 File Hash" value={evidence.fileHash} color="#C7AA6D" />
        <HashField label="IPFS Content ID (CID)" value={evidence.ipfsCID} color="#79AC8B" />
        <HashField label="Blockchain Transaction Hash" value={evidence.blockchainTx} color="#A5C9AF" />

        {evidence.blockchainTx && (
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2 rounded" style={{ background:'rgba(0,0,0,0.25)', border:'1px solid rgba(165,201,175,0.1)' }}>
              <span className="text-slate-600">Block: </span><span className="text-emerald-400">#{evidence.blockchainBlock || '—'}</span>
            </div>
            <div className="p-2 rounded" style={{ background:'rgba(0,0,0,0.25)', border:'1px solid rgba(165,201,175,0.1)' }}>
              <span className="text-slate-600">Network: </span><span className="text-emerald-400">Ethereum Sepolia (11155111)</span>
            </div>
          </div>
        )}

        {/* IPFS visual proof */}
        {evidence.ipfsUrl && (
          <div className="p-3 rounded-xl" style={{ background:'rgba(121,172,139,0.05)', border:'1px solid rgba(121,172,139,0.2)' }}>
            <div className="flex items-center gap-2 mb-2">
              <Globe size={13} className="text-emerald-400" />
              <span className="text-xs font-mono font-bold text-emerald-400">FILE ON IPFS — DECENTRALIZED STORAGE</span>
            </div>
            <p className="text-xs text-slate-500 font-mono mb-2">
              Encrypted evidence is stored through Pinata using content-addressed storage. Authorized users can retrieve and verify the original file.
            </p>
            <a href="#" onClick={async (event) => {
      event.preventDefault();
      try {
        const response = await axios.get(
          `/evidence/${evidence._id}/download`,
          { responseType: 'blob' }
        );
        const url = URL.createObjectURL(
          new Blob([response.data], {
            type: 'application/octet-stream'
          })
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = evidence.originalName || 'evidence.bin';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        alert('Secure download unavailable. Evidence integrity or access could not be confirmed.');
      }
    }}
              className="flex items-center justify-center gap-2 w-full py-2 rounded-lg text-sm font-mono font-bold transition-all"
              style={{ background:'rgba(121,172,139,0.12)', border:'1px solid rgba(121,172,139,0.35)', color:'#79AC8B' }}>
              <Globe size={14} /> Download Evidence
            </a>
            <p className="text-xs text-slate-700 font-mono mt-2 text-center">
              Encrypted IPFS content: {evidence.ipfsCID?.slice(0,20)}...
            </p>
          </div>
        )}

        <div className="flex gap-3 flex-wrap pt-1">
          {hasRole('ADMIN', 'FORENSIC') && evidence.verificationStatus !== 'VERIFIED' && (
            <button onClick={handleVerify} disabled={verifying}
              className="btn-primary text-xs flex items-center gap-1.5 py-2 px-4">
              {verifying ? <><Loader size={12} className="animate-spin" /> Querying Blockchain...</> : <><Shield size={12} /> Run Integrity Check</>}
            </button>
          )}
        </div>
      </div>

      {/* ── TAMPER SIMULATION (DEMO) ── */}
      {evidence.blockchainTx && (
        <TamperSimulator evidence={evidence} />
      )}

      {/* Metadata */}
      <div className="glass-card p-5">
        <h2 className="font-display font-bold text-white text-sm mb-4">Evidence Metadata</h2>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          {[
            { label: 'Uploaded By', value: evidence.uploadedBy?.name },
            { label: 'Upload Date', value: new Date(evidence.createdAt).toLocaleString() },
            { label: 'Case', value: evidence.caseId?.caseNumber || 'N/A' },
            { label: 'Wallet Address', value: evidence.walletAddress ? `${evidence.walletAddress.slice(0,10)}...${evidence.walletAddress.slice(-6)}` : 'None' },
            { label: 'Blockchain Block', value: evidence.blockchainBlock ? `#${evidence.blockchainBlock}` : 'N/A' },
            { label: 'Verified By', value: evidence.verifiedBy?.name || 'Not yet verified' },
          ].map(({ label, value }) => (
            <div key={label}>
              <div className="text-xs text-slate-600 font-mono mb-0.5">{label}</div>
              <div className="text-white text-sm">{value || '—'}</div>
            </div>
          ))}
        </div>
        {evidence.description && (
          <div className="mt-4 pt-4 border-t border-white/5">
            <div className="text-xs text-slate-600 font-mono mb-1">DESCRIPTION</div>
            <p className="text-slate-300 text-sm">{evidence.description}</p>
          </div>
        )}
      </div>

          {evidence.chainOfCustody?.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="font-display font-bold text-white mb-5 flex items-center gap-2 text-sm">
            <LinkIcon size={15} className="text-emerald-400" /> Chain of Custody Timeline
            <span className="text-xs text-slate-600 font-mono">({evidence.chainOfCustody.length} blocks)</span>
          </h2>
          <div className="space-y-0">
            {evidence.chainOfCustody.map((event, i) => (
              <CustodyItem key={i} event={event} index={i} isLast={i === evidence.chainOfCustody.length - 1} />
            ))}
          </div>
          <div className="mt-2 p-2.5 rounded-lg text-xs font-mono"
            style={{ background:'rgba(117,183,152,0.04)', border:'1px solid rgba(117,183,152,0.15)', color:'#79AC8B' }}>
            Custody events are recorded in the application audit trail.
          </div>
        </div>
      )}
    </div>
  );
}
