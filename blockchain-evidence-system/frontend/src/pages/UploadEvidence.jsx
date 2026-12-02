import React, { useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft, Upload, FileText, Hash, Shield, CheckCircle,
  AlertCircle, Loader, X, UploadCloud, Copy, ExternalLink,
  Database, Cpu, Globe, Lock
} from 'lucide-react';

const sha256 = async (buffer) => {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
};

const CopyBtn = ({ value }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="ml-2 text-slate-600 hover:text-emerald-400 transition-colors flex-shrink-0" title="Copy">
      {copied ? <CheckCircle size={11} className="text-green-400" /> : <Copy size={11} />}
    </button>
  );
};

const HashRow = ({ label, value, color = '#A5C9AF' }) => (
  <div className="p-3 rounded-lg" style={{ background: 'rgba(0,0,0,0.35)', border: `1px solid ${color}20` }}>
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-xs font-mono uppercase tracking-widest" style={{ color }}>{label}</span>
      {value && <CopyBtn value={value} />}
    </div>
    <div className="text-xs font-mono break-all" style={{ color: value ? '#C5D5CA' : '#82998A' }}>
      {value || '—'}
    </div>
  </div>
);

// Step definitions
const STEPS = [
  { id: 1, label: 'Hashing File',          icon: Hash,     desc: 'Computing SHA-256 fingerprint...', color: '#C7AA6D' },
  { id: 2, label: 'Uploading to IPFS',     icon: Globe,    desc: 'Pinning to IPFS via Pinata...', color: '#79AC8B' },
  { id: 3, label: 'Writing to Blockchain', icon: Cpu,      desc: 'Calling storeEvidenceHash()...', color: '#A5C9AF' },
  { id: 4, label: 'Saving to Database',    icon: Database, desc: 'Recording to MongoDB...', color: '#75B798' },
];

export default function UploadEvidence() {
  const { id: caseId } = useParams();
  const [file, setFile] = useState(null);
  const [fileHash, setFileHash] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceType, setEvidenceType] = useState('OTHER');

  // status: 'idle' | 'uploading' | 'done' | 'error'
  const [status, setStatus] = useState('idle');
  const [currentStep, setCurrentStep] = useState(0); // 0=none, 1,2,3,4=active, 5=all done
  const [completedSteps, setCompletedSteps] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const handleFile = useCallback(async (f) => {
    if (!f) return;
    setFile(f); setFileHash(''); setError('');
    const hash = await sha256(await f.arrayBuffer());
    setFileHash(hash);
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const markDone = (stepNum) => {
    setCompletedSteps(prev => [...prev, stepNum]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return setError('Please select a file');

    setError('');
    setStatus('uploading');
    setCompletedSteps([]);

    // Step 1 — Hash (already done, instant)
    setCurrentStep(1);
    await new Promise(r => setTimeout(r, 400));
    markDone(1);

    // Step 2 — IPFS + Blockchain + MongoDB (real API call)
    setCurrentStep(2);

    // Start elapsed timer
    const startTime = Date.now();
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    const fd = new FormData();
    fd.append('file', file);
    fd.append('caseId', caseId);
    fd.append('description', description);
    fd.append('evidenceType', evidenceType);

    try {
      const res = await axios.post('/evidence/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000, // 3 minutes
      });

      clearInterval(timer);

      // Mark remaining steps done quickly
      markDone(2);
      setCurrentStep(3);
      await new Promise(r => setTimeout(r, 300));
      markDone(3);
      setCurrentStep(4);
      await new Promise(r => setTimeout(r, 300));
      markDone(4);
      setCurrentStep(5);

      await new Promise(r => setTimeout(r, 500));
      setResult(res.data);
      setStatus('done');

    } catch (err) {
      clearInterval(timer);
      setStatus('error');
      setCurrentStep(0);
      setCompletedSteps([]);
      setError(err.response?.data?.error || 'Upload failed. Check Pinata keys and blockchain connection.');
    }
  };

  // Processing Screen
  if (status === 'uploading') return (
    <div className="max-w-xl mx-auto">
      <div className="glass-card p-8">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: 'rgba(165,201,175,0.08)', border: '2px solid rgba(165,201,175,0.35)' }}>
            <Loader size={26} style={{ color: '#A5C9AF' }} className="animate-spin" />
          </div>
          <h2 className="text-lg font-display font-bold text-white">Securing Evidence</h2>
          <p className="text-slate-600 text-xs font-mono mt-1">DO NOT close this window</p>
          {elapsed > 3 && (
            <p className="text-slate-700 text-xs font-mono mt-0.5">
              Uploading to IPFS... {elapsed}s elapsed
            </p>
          )}
        </div>

        <div className="space-y-2 mb-6">
          {STEPS.map((s) => {
            const done = completedSteps.includes(s.id);
            const active = currentStep === s.id && !done;
            const Icon = s.icon;
            return (
              <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl transition-all"
                style={{
                  background: active ? `${s.color}0a` : done ? 'rgba(117,183,152,0.04)' : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${active ? s.color + '40' : done ? 'rgba(117,183,152,0.25)' : 'rgba(255,255,255,0.05)'}`,
                  opacity: (!done && !active && currentStep < s.id) ? 0.4 : 1
                }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: done ? 'rgba(117,183,152,0.12)' : active ? `${s.color}15` : 'transparent' }}>
                  {done
                    ? <CheckCircle size={16} className="text-green-400" />
                    : active
                      ? <Loader size={16} className="animate-spin" style={{ color: s.color }} />
                      : <Icon size={16} className="text-slate-600" />}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium"
                    style={{ color: done ? '#79AC8B' : active ? s.color : '#91A99B' }}>
                    {s.label}
                  </div>
                  {active && <div className="text-xs text-slate-600 font-mono mt-0.5">{s.desc}</div>}
                  {done && <div className="text-xs text-green-600 font-mono mt-0.5">✓ complete</div>}
                </div>
              </div>
            );
          })}
        </div>

        {/* live hash */}
        {fileHash && (
          <div className="p-3 rounded-lg" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(199,170,109,0.2)' }}>
            <div className="text-xs font-mono text-yellow-400 mb-1.5">SHA-256 HASH GENERATED</div>
            <div className="text-xs font-mono text-slate-400 break-all">{fileHash}</div>
          </div>
        )}

        {currentStep >= 2 && (
          <div className="mt-2 p-3 rounded-lg" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(165,201,175,0.2)' }}>
            <div className="text-xs font-mono text-emerald-400 mb-1">⛓ ETHEREUM TRANSACTION PENDING</div>
            <div className="text-xs text-slate-600 font-mono">contract.storeEvidenceHash(id, hash, cid, caseId)</div>
            <div className="text-xs text-slate-700 font-mono mt-0.5">Network: Ethereum Sepolia  •  Chain ID: 11155111</div>
          </div>
        )}
      </div>
    </div>
  );

  // Success Screen
  if (status === 'done' && result) {
    const ev = result.evidence;
    const hasTx = !!ev?.blockchainTx;
    return (
      <div className="max-w-xl mx-auto space-y-4 animate-fadeIn">

        {/* success banner */}
        <div className="glass-card p-6 text-center"
          style={{ background: 'linear-gradient(135deg,rgba(117,183,152,0.05),rgba(165,201,175,0.03))', border: '1px solid rgba(117,183,152,0.28)' }}>
          <div className="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center"
            style={{ background: 'rgba(117,183,152,0.1)', border: '2px solid rgba(117,183,152,0.35)' }}>
            <CheckCircle size={28} className="text-green-400" />
          </div>
          <h2 className="text-xl font-display font-bold text-white mb-1">Evidence Secured!</h2>
          <p className="text-slate-500 text-xs font-mono">Hashed • Stored on IPFS • Recorded on Blockchain</p>
        </div>

        {/* blockchain tx */}
        {hasTx && (
          <div className="glass-card p-5" style={{ border: '1px solid rgba(165,201,175,0.25)' }}>
            <div className="flex items-center gap-2 mb-4">
              <Cpu size={15} className="text-emerald-400" />
              <span className="font-display font-bold text-white text-sm">⛓ Blockchain Confirmation</span>
              <span className="ml-auto text-xs px-2 py-0.5 rounded font-mono"
                style={{ background: 'rgba(117,183,152,0.1)', color: '#75B798', border: '1px solid rgba(117,183,152,0.25)' }}>
                ON-CHAIN ✓
              </span>
            </div>
            <div className="space-y-2">
              <HashRow label="Transaction Hash" value={ev?.blockchainTx} color="#A5C9AF" />
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2 rounded" style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(165,201,175,0.12)' }}>
                  <span className="text-slate-600">Block: </span>
                  <span className="text-emerald-400">#{ev?.blockchainBlock || '—'}</span>
                </div>
                <div className="p-2 rounded" style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(165,201,175,0.12)' }}>
                  <span className="text-slate-600">Network: </span>
                  <span className="text-emerald-400">Ethereum Sepolia (11155111)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* IPFS */}
        <div className="glass-card p-5" style={{ border: '1px solid rgba(121,172,139,0.18)' }}>
          <div className="flex items-center gap-2 mb-4">
            <Globe size={15} className="text-emerald-400" />
            <span className="font-display font-bold text-white text-sm">🌐 IPFS Decentralized Storage</span>
          </div>
          <HashRow label="IPFS Content ID (CID)" value={ev?.ipfsCID} color="#79AC8B" />
          {ev?.ipfsUrl && (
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
              className="mt-3 flex items-center gap-2 text-xs font-mono text-emerald-400 hover:text-emerald-300 transition-colors p-2 rounded"
              style={{ background: 'rgba(121,172,139,0.05)', border: '1px solid rgba(121,172,139,0.12)' }}>
              <ExternalLink size={11} /> Download Evidence
            </a>
          )}
          <p className="text-xs text-slate-700 font-mono mt-2 p-2">
            Encrypted storage via Pinata | Content-addressed retrieval
          </p>
        </div>

        {/* crypto proof */}
        <div className="glass-card p-5" style={{ border: '1px solid rgba(199,170,109,0.18)' }}>
          <div className="flex items-center gap-2 mb-4">
            <Hash size={15} className="text-yellow-400" />
            <span className="font-display font-bold text-white text-sm">🔐 Cryptographic Proof</span>
          </div>
          <div className="space-y-2">
            <HashRow label="SHA-256 File Hash" value={ev?.fileHash} color="#C7AA6D" />
            <HashRow label="Evidence ID" value={ev?.evidenceId} color="#ff8c00" />
          </div>
          <div className="mt-3 p-3 rounded-lg text-xs font-mono"
            style={{ background: 'rgba(199,170,109,0.03)', border: '1px solid rgba(199,170,109,0.1)' }}>
            <div className="text-yellow-500 mb-1">How tamper detection works:</div>
            <div className="text-slate-600 space-y-0.5 leading-relaxed">
              <div>→ Hash stored in MongoDB AND on blockchain (immutable)</div>
              <div>→ If file is modified, SHA-256 will be different</div>
              <div>→ Forensic verify: blockchain hash vs current = TAMPERED</div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => { setStatus('idle'); setFile(null); setFileHash(''); setResult(null); setCompletedSteps([]); setElapsed(0); }}
            className="btn-secondary flex-1">
            Upload Another
          </button>
          <Link to={`/evidence/${ev?._id}`} className="btn-secondary flex-1 text-center">View Evidence</Link>
          <Link to={`/cases/${caseId}`} className="btn-primary flex-1 text-center">Back to Case</Link>
        </div>
      </div>
    );
  }

  // Upload Form
  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fadeIn">
      <Link to={`/cases/${caseId}`} className="inline-flex items-center gap-2 text-slate-500 hover:text-white text-sm">
        <ArrowLeft size={16} /> Back to Case
      </Link>
      <div>
        <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
          <Upload size={22} className="text-emerald-400" /> Upload Evidence
        </h1>
        <p className="text-slate-500 text-sm mt-1 font-mono">Hash → IPFS → Blockchain → MongoDB</p>
      </div>

      {error && (
        <div className="p-4 rounded-lg flex items-start gap-3 text-red-400"
          style={{ background: 'rgba(213,138,128,0.07)', border: '1px solid rgba(213,138,128,0.25)' }}>
          <AlertCircle size={17} className="flex-shrink-0 mt-0.5" />{error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* drop zone */}
        <div onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)} onDrop={onDrop}
          className={`rounded-xl border-2 border-dashed p-10 text-center transition-all cursor-pointer ${dragging ? 'border-emerald-400 bg-emerald-400/5' : 'border-slate-700 hover:border-slate-600'}`}
          onClick={() => document.getElementById('fileInput').click()}>
          <input id="fileInput" type="file" className="hidden" onChange={e => handleFile(e.target.files[0])} />
          {file ? (
            <div>
              <div className="flex items-center justify-center gap-2 mb-2">
                <FileText size={22} className="text-emerald-400" />
                <span className="text-white font-medium text-sm">{file.name}</span>
                <button type="button" onClick={e => { e.stopPropagation(); setFile(null); setFileHash(''); }} className="text-slate-500 hover:text-red-400"><X size={15} /></button>
              </div>
              <div className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB • {file.type}</div>
            </div>
          ) : (
            <div>
              <UploadCloud size={32} className="mx-auto mb-3 text-slate-600" />
              <p className="text-slate-400 text-sm font-medium">Drop evidence file here</p>
              <p className="text-xs text-slate-600 mt-1">or click to browse • max 100MB</p>
            </div>
          )}
        </div>

        {/* live hash preview */}
        {fileHash && (
          <div className="p-4 rounded-xl" style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(199,170,109,0.22)' }}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Hash size={13} className="text-yellow-400" />
                <span className="text-xs font-mono text-yellow-400 uppercase tracking-widest">SHA-256 Hash Preview</span>
              </div>
              <CopyBtn value={fileHash} />
            </div>
            <div className="text-xs font-mono text-slate-300 break-all p-2 rounded" style={{ background: 'rgba(0,0,0,0.3)' }}>
              {fileHash}
            </div>
            <p className="text-xs text-slate-700 mt-2 font-mono">✓ Will be stored immutably on Ethereum blockchain</p>
          </div>
        )}

        {/* form fields */}
        <div className="glass-card p-4 space-y-4">
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-widest">Evidence Type</label>
            <select value={evidenceType} onChange={e => setEvidenceType(e.target.value)} className="input-field">
              {['PHOTO','VIDEO','DOCUMENT','AUDIO','FORENSIC_REPORT','OTHER'].map(t => <option key={t} value={t}>{t.replace('_',' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-widest">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="Describe this evidence item..." className="input-field resize-none" />
          </div>
        </div>

        {/* pipeline visual */}
        <div className="p-4 rounded-xl" style={{ background: 'rgba(165,201,175,0.03)', border: '1px solid rgba(165,201,175,0.12)' }}>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-500 mb-3">
            <Lock size={11} /> EVIDENCE SECURITY PIPELINE
          </div>
          <div className="flex flex-wrap items-center gap-1 text-xs">
            {[
              { icon: Hash, label: 'SHA-256', color: '#C7AA6D' }, { arrow: true },
              { icon: Globe, label: 'IPFS/Pinata', color: '#79AC8B' }, { arrow: true },
              { icon: Cpu, label: 'Ethereum', color: '#A5C9AF' }, { arrow: true },
              { icon: Database, label: 'MongoDB', color: '#75B798' },
            ].map((item, i) => item.arrow ? (
              <span key={i} className="text-slate-700 font-mono">→</span>
            ) : (
              <div key={i} className="flex items-center gap-1 px-2 py-1 rounded font-mono"
                style={{ background: `${item.color}0d`, border: `1px solid ${item.color}22`, color: item.color }}>
                <item.icon size={10} />{item.label}
              </div>
            ))}
          </div>
        </div>

        <button type="submit" disabled={!file || status === 'uploading'}
          className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-3">
          <Shield size={16} /> Securely Upload to Blockchain
        </button>
      </form>
    </div>
  );
}
