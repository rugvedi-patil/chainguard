import CaseWorkflow from '../components/CaseWorkflow';
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft, Upload, Shield, Clock, MapPin, User, Hash,
  ExternalLink, CheckCircle, AlertTriangle, Loader, FileText, Cpu
} from 'lucide-react';

const STATUS_COLORS = {
  VERIFIED: { color: '#75B798', label: 'VERIFIED', cls: 'status-verified' },
  PENDING: { color: '#C7AA6D', label: 'PENDING', cls: 'status-pending' },
  TAMPERED: { color: '#D58A80', label: 'TAMPERED', cls: 'status-tampered' },
  FAILED: { color: '#ff6b35', label: 'FAILED', cls: 'status-failed' }
};

const EvidenceCard = ({ ev, onVerify, canVerify }) => {
  const status = STATUS_COLORS[ev.verificationStatus] || STATUS_COLORS.PENDING;
  const [verifying, setVerifying] = useState(false);
  const hasTx = !!ev.blockchainTx;

  const handleVerify = async () => {
    setVerifying(true);
    try { await onVerify(ev._id); } finally { setVerifying(false); }
  };

  return (
    <div className="glass-card p-4 glass-card-hover flex flex-col" style={{ border: hasTx ? '1px solid rgba(165,201,175,0.18)' : undefined }}>

      {/* top row: name + status */}
      <div className="flex items-start justify-between mb-2 gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <FileText size={13} className="text-emerald-400 flex-shrink-0" />
            <span className="text-sm font-medium text-white truncate">{ev.originalName}</span>
          </div>
          <span className="text-xs text-slate-500 font-mono">{ev.evidenceType} • {(ev.fileSize/1024).toFixed(1)} KB</span>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded font-mono flex-shrink-0 ${status.cls}`}>{status.label}</span>
      </div>

      {/* ON-CHAIN badge */}
      {hasTx ? (
        <div className="flex items-center gap-1.5 mb-3 px-2 py-1.5 rounded-lg"
          style={{ background:'rgba(165,201,175,0.07)', border:'1px solid rgba(165,201,175,0.22)' }}>
          <Cpu size={11} style={{ color:'#A5C9AF' }} />
          <span className="text-xs font-mono text-emerald-400 font-bold">ON-CHAIN ✓</span>
          <span className="text-xs font-mono text-slate-600 ml-auto">Block #{ev.blockchainBlock || '?'}</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 mb-3 px-2 py-1.5 rounded-lg"
          style={{ background:'rgba(199,170,109,0.05)', border:'1px solid rgba(199,170,109,0.15)' }}>
          <span className="text-xs font-mono text-yellow-600">⏳ Blockchain TX pending</span>
        </div>
      )}

      {/* hashes */}
      <div className="space-y-1.5 mb-3 flex-1">
        {[
          { label:'SHA-256', value: ev.fileHash, color:'#C7AA6D' },
          { label:'IPFS CID', value: ev.ipfsCID, color:'#79AC8B' },
          ...(hasTx ? [{ label:'TX HASH', value: ev.blockchainTx, color:'#A5C9AF' }] : []),
        ].map(({ label, value, color }) => (
          <div key={label}>
            <p className="text-xs font-mono mb-0.5" style={{ color }}>{label}</p>
            <div className="hash-display text-xs truncate">{value}</div>
          </div>
        ))}
      </div>

      {/* uploader + date */}
      <div className="flex items-center justify-between text-xs text-slate-600 mb-3 font-mono">
        <span>By: {ev.uploadedBy?.name}</span>
        <span>{new Date(ev.createdAt).toLocaleDateString()}</span>
      </div>

      {/* actions */}
      <div className="flex gap-2 flex-wrap">
        <Link to={`/evidence/${ev._id}`} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1">
          <ExternalLink size={11} /> View
        </Link>
        {canVerify && ev.verificationStatus !== 'VERIFIED' && (
          <button onClick={handleVerify} disabled={verifying}
            className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
            {verifying ? <><div className="spinner" style={{ width:12, height:12 }} /> Checking...</> : <><Shield size={11} /> Verify</>}
          </button>
        )}
        {ev.ipfsUrl && (
          <a href="#" onClick={async (event) => {
      event.preventDefault();
      try {
        const response = await axios.get(
          `/evidence/${ev._id}/download`,
          { responseType: 'blob' }
        );
        const url = URL.createObjectURL(
          new Blob([response.data], {
            type: 'application/octet-stream'
          })
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = ev.originalName || 'evidence.bin';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        alert('Secure download unavailable. Evidence integrity or access could not be confirmed.');
      }
    }}
            className="text-xs px-3 py-1.5 rounded text-slate-400 hover:text-emerald-400 border border-white/10 hover:border-emerald-400/30 transition-all flex items-center gap-1">
            IPFS <ExternalLink size={10} />
          </a>
        )}
      </div>
    </div>
  );
};

export default function CaseDetails() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const [caseDoc, setCaseDoc] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await axios.get(`/cases/${id}`);
      setCaseDoc(res.data.case);
      setEvidence(res.data.evidence || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load case');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleVerify = async (evidenceId) => {
    try {
      const res = await axios.post(`/evidence/verify/${evidenceId}`);
      setEvidence(prev => prev.map(e => e._id === evidenceId ? res.data.evidence : e));
    } catch (err) {
      alert(err.response?.data?.error || 'Verification failed');
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
    </div>
  );

  if (error) return (
    <div className="glass-card p-8 text-center text-red-400">{error}</div>
  );

  if (!caseDoc) return null;

  const STATUS_C = { OPEN: '#79AC8B', UNDER_INVESTIGATION: '#C7AA6D', CLOSED: '#75B798', ARCHIVED: '#91A99B' };
  const PRIORITY_C = { CRITICAL: '#D58A80', HIGH: '#ff6b35', MEDIUM: '#C7AA6D', LOW: '#75B798' };

  const verifiedCount = evidence.filter(e => e.verificationStatus === 'VERIFIED').length;
  const tamperedCount = evidence.filter(e => e.verificationStatus === 'TAMPERED').length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Back */}
      <Link to="/cases" className="inline-flex items-center gap-2 text-slate-500 hover:text-white text-sm transition-colors">
        <ArrowLeft size={16} />
        Back to Cases
      </Link>
      <CaseWorkflow caseId={id} />

      {/* Case header */}
      <div className="glass-card p-6" style={{ borderLeft: `4px solid ${PRIORITY_C[caseDoc.priority]}` }}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-slate-500">{caseDoc.caseNumber}</span>
              <span className="text-xs px-2 py-0.5 rounded font-mono"
                style={{ color: STATUS_C[caseDoc.status], background: `${STATUS_C[caseDoc.status]}15`, border: `1px solid ${STATUS_C[caseDoc.status]}30` }}>
                {caseDoc.status.replace('_', ' ')}
              </span>
            </div>
            <h1 className="text-2xl font-display font-bold text-white">{caseDoc.title}</h1>
            {caseDoc.description && <p className="text-slate-400 text-sm mt-2">{caseDoc.description}</p>}
          </div>
          {hasRole('ADMIN', 'POLICE') && (
            <Link to={`/cases/${id}/upload`} className="btn-primary flex items-center gap-2">
              <Upload size={16} /> Upload Evidence
            </Link>
          )}
        </div>

        <div className="grid sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-white/5">
          <div className="flex items-center gap-2 text-sm">
            <Clock size={14} className="text-slate-500" />
            <div>
              <div className="text-xs text-slate-600">Incident Date</div>
              <div className="text-white">{new Date(caseDoc.incidentDate).toLocaleDateString()}</div>
            </div>
          </div>
          {caseDoc.location && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin size={14} className="text-slate-500" />
              <div>
                <div className="text-xs text-slate-600">Location</div>
                <div className="text-white">{caseDoc.location}</div>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 text-sm">
            <User size={14} className="text-slate-500" />
            <div>
              <div className="text-xs text-slate-600">Assigned Officer</div>
              <div className="text-white">{caseDoc.assignedOfficer?.name}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Hash size={14} className="text-slate-500" />
            <div>
              <div className="text-xs text-slate-600">Category</div>
              <div className="text-white">{caseDoc.category}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Evidence stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-display font-bold text-white">{evidence.length}</div>
          <div className="text-xs text-slate-500 font-mono mt-1">TOTAL EVIDENCE</div>
        </div>
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-display font-bold" style={{ color: '#75B798' }}>{verifiedCount}</div>
          <div className="text-xs text-slate-500 font-mono mt-1">VERIFIED</div>
        </div>
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-display font-bold" style={{ color: '#D58A80' }}>{tamperedCount}</div>
          <div className="text-xs text-slate-500 font-mono mt-1">TAMPERED</div>
        </div>
      </div>

      {/* Tampered alert */}
      {tamperedCount > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-xl text-red-400"
          style={{ background: 'rgba(213,138,128,0.08)', border: '1px solid rgba(213,138,128,0.3)' }}>
          <AlertTriangle size={20} className="flex-shrink-0" />
          <div>
            <div className="font-bold font-display">Tampered Evidence Detected!</div>
            <div className="text-sm opacity-80">{tamperedCount} evidence item(s) have been flagged as tampered. Blockchain hash mismatch detected.</div>
          </div>
        </div>
      )}

      {/* Evidence grid */}
      <div>
        <h2 className="font-display font-bold text-white text-lg mb-4">Evidence Items</h2>
        {evidence.length === 0 ? (
          <div className="glass-card p-10 text-center text-slate-600">
            <Upload size={36} className="mx-auto mb-3 opacity-50" />
            <p>No evidence uploaded yet</p>
            {hasRole('ADMIN', 'POLICE') && (
              <Link to={`/cases/${id}/upload`} className="btn-primary inline-flex items-center gap-2 mt-3 text-sm">
                <Upload size={14} /> Upload First Evidence
              </Link>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {evidence.map(ev => (
              <EvidenceCard
                key={ev._id}
                ev={ev}
                onVerify={handleVerify}
                canVerify={hasRole('ADMIN', 'FORENSIC')}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
