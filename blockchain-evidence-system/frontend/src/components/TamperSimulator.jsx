import React, { useState } from 'react';
import { Loader } from 'lucide-react';

const TamperSimulator = ({ evidence }) => {
  const [mode, setMode] = useState('idle');
  const [result, setResult] = useState(null);

  if (!evidence) return null;

  const realHash = evidence.fileHash || '';
  const fakeHash = realHash.length > 22
    ? realHash.slice(0, 10) + 'ff3a9b2c1d8e' + realHash.slice(22)
    : 'aabbccddeeff00112233445566778899aabbccddeeff001122334455';

  const simulate = (type) => {
    setMode('simulating');
    setTimeout(() => { setResult(type); setMode('result'); }, 2000);
  };
  const reset = () => { setMode('idle'); setResult(null); };

  return (
    <div className="glass-card p-5" style={{ border: '2px dashed rgba(255,204,0,0.25)' }}>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-base">🧪</span>
        <h3 className="font-display font-bold text-white text-sm">Demo — Tamper Detection Simulation</h3>
        <span className="text-xs px-2 py-0.5 rounded font-mono"
          style={{ background: 'rgba(255,204,0,0.1)', color: '#ffcc00', border: '1px solid rgba(255,204,0,0.25)' }}>
          DEMO MODE
        </span>
      </div>
      <p className="text-xs text-slate-500 font-mono mb-4">
        Simulate what happens when evidence is tampered with. Use this to demonstrate blockchain tamper detection to examiners.
      </p>

      {mode === 'idle' && (
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => simulate('verified')}
            className="flex flex-col items-center gap-2 p-4 rounded-xl transition-all text-center"
            style={{ background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.2)', color: '#00ff88' }}>
            <span className="text-2xl">✅</span>
            <span className="text-xs font-mono font-bold">Simulate VERIFIED</span>
            <span className="text-xs text-slate-600 font-mono">Hash matches blockchain</span>
          </button>
          <button onClick={() => simulate('tampered')}
            className="flex flex-col items-center gap-2 p-4 rounded-xl transition-all text-center"
            style={{ background: 'rgba(255,51,102,0.05)', border: '1px solid rgba(255,51,102,0.2)', color: '#ff3366' }}>
            <span className="text-2xl">🚨</span>
            <span className="text-xs font-mono font-bold">Simulate TAMPERED</span>
            <span className="text-xs text-slate-600 font-mono">Hash mismatch detected</span>
          </button>
        </div>
      )}

      {mode === 'simulating' && (
        <div className="space-y-2 py-2">
          {[
            { label: 'Fetching hash from Ethereum blockchain...', color: '#00d4ff' },
            { label: 'Computing current file SHA-256...', color: '#ffcc00' },
            { label: 'Comparing hashes...', color: '#1e90ff' },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded text-xs font-mono"
              style={{ background: 'rgba(0,0,0,0.2)' }}>
              <Loader size={11} className="animate-spin" style={{ color: s.color }} />
              <span style={{ color: s.color }}>{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {mode === 'result' && result === 'verified' && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl text-center"
            style={{ background: 'rgba(0,255,136,0.06)', border: '2px solid rgba(0,255,136,0.35)' }}>
            <div className="text-2xl mb-1">✅</div>
            <div className="font-display font-bold text-green-400">EVIDENCE INTACT — NOT TAMPERED</div>
            <div className="text-xs text-slate-500 font-mono mt-1">Blockchain hash matches current file hash</div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-lg"
              style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(0,255,136,0.2)' }}>
              <div className="text-xs font-mono text-green-500 mb-1">⛓ BLOCKCHAIN HASH</div>
              <div className="text-xs font-mono text-slate-300 break-all">{realHash.slice(0, 32)}...</div>
            </div>
            <div className="p-2.5 rounded-lg"
              style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(0,255,136,0.2)' }}>
              <div className="text-xs font-mono text-green-500 mb-1">✓ CURRENT FILE HASH</div>
              <div className="text-xs font-mono text-slate-300 break-all">{realHash.slice(0, 32)}...</div>
            </div>
          </div>
          <div className="p-2 rounded text-xs font-mono text-center text-green-600"
            style={{ background: 'rgba(0,255,136,0.05)' }}>
            → Both hashes IDENTICAL → Evidence is admissible in court
          </div>
          <button onClick={reset} className="w-full btn-secondary text-xs py-2">Reset Simulation</button>
        </div>
      )}

      {mode === 'result' && result === 'tampered' && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl text-center"
            style={{ background: 'rgba(255,51,102,0.08)', border: '2px solid rgba(255,51,102,0.5)' }}>
            <div className="text-2xl mb-1">🚨</div>
            <div className="font-display font-bold text-red-400">TAMPERED — HASH MISMATCH DETECTED</div>
            <div className="text-xs text-slate-500 font-mono mt-1">File has been modified after upload!</div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-lg"
              style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(0,255,136,0.2)' }}>
              <div className="text-xs font-mono text-green-500 mb-1">⛓ BLOCKCHAIN HASH (original)</div>
              <div className="text-xs font-mono text-slate-300 break-all">{realHash.slice(0, 32)}...</div>
            </div>
            <div className="p-2.5 rounded-lg"
              style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,51,102,0.35)' }}>
              <div className="text-xs font-mono text-red-400 mb-1">✗ MODIFIED FILE HASH</div>
              <div className="text-xs font-mono text-red-300 break-all">
                {fakeHash ? fakeHash.slice(0, 32) : '—'}...
              </div>
            </div>
          </div>
          <div className="p-2 rounded text-xs font-mono text-center text-red-500"
            style={{ background: 'rgba(255,51,102,0.06)' }}>
            → Hashes DO NOT MATCH → Evidence has been compromised
          </div>
          <div className="p-2.5 rounded-lg text-xs font-mono"
            style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="text-slate-500 mb-1">Why blockchain prevents this:</div>
            <div className="text-slate-600">→ Original hash is stored PERMANENTLY on Ethereum</div>
            <div className="text-slate-600">→ Blockchain has no delete or edit function</div>
            <div className="text-slate-600">→ Attacker cannot change both blockchain AND IPFS</div>
            <div className="text-green-700 mt-1">→ Tamper is detected INSTANTLY and logged</div>
          </div>
          <button onClick={reset} className="w-full btn-secondary text-xs py-2">Reset Simulation</button>
        </div>
      )}
    </div>
  );
};

export default TamperSimulator;
