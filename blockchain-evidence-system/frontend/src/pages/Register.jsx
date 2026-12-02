import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, User, Mail, Lock, Wallet, AlertCircle, CheckCircle, Clock, Hash, Globe, Cpu } from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function Register() {
  const [form, setForm] = useState({ name:'', email:'', password:'', confirmPassword:'', role:'POLICE', walletAddress:'', department:'', badgeNumber:'' });
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [success,    setSuccess]    = useState(false);
  const [connecting, setConnecting] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const connectWallet = async () => {
    if (!window.ethereum) { setError('MetaMask not installed'); return; }
    setConnecting(true);
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      setForm(f => ({ ...f, walletAddress: accounts[0] }));
    } catch { setError('Failed to connect wallet'); }
    finally { setConnecting(false); }
  };

  const handleSubmit = async e => {
    e.preventDefault(); setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    setLoading(true);
    try {
      await axios.post(`${API_URL}/auth/register`, {
        name: form.name, email: form.email, password: form.password,
        role: form.role, walletAddress: form.walletAddress || undefined,
        department: form.department, badgeNumber: form.badgeNumber,
      });
      setSuccess(true);
    } catch (err) { setError(err.response?.data?.error || 'Registration failed.'); }
    finally { setLoading(false); }
  };

  // ── Success Screen ──
  if (success) return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background:'#080c14' }}>
      <div className="w-full max-w-md text-center">
        <div className="glass-card p-10">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ background:'rgba(255,204,0,0.1)', border:'2px solid rgba(255,204,0,0.4)' }}>
            <Clock size={36} style={{ color:'#ffcc00' }} />
          </div>
          <h2 className="text-2xl font-display font-bold text-white mb-3">Registration Submitted!</h2>
          <p className="text-slate-400 mb-6 text-sm leading-relaxed">
            Your account is <strong style={{ color:'#ffcc00' }}>pending admin approval</strong>.<br />
            You will be able to login once approved.
          </p>
          <div className="p-4 rounded-lg mb-4 text-left space-y-2" style={{ background:'rgba(30,144,255,0.06)', border:'1px solid rgba(30,144,255,0.2)' }}>
            {[['Name', form.name, '#fff'], ['Email', form.email, '#fff'], ['Role', form.role, '#1e90ff']].map(([l,v,c]) => (
              <div key={l} className="flex justify-between text-sm font-mono">
                <span className="text-slate-500">{l}</span><span style={{ color:c }}>{v}</span>
              </div>
            ))}
          </div>
          <div className="p-3 rounded-lg mb-5 text-xs font-mono" style={{ background:'rgba(0,212,255,0.05)', border:'1px solid rgba(0,212,255,0.15)' }}>
            <div className="text-cyan-500 mb-1">⛓ Once approved, all your evidence uploads will be:</div>
            <div className="text-slate-600">→ Hashed with SHA-256 &amp; stored on Ethereum</div>
            <div className="text-slate-600">→ Pinned to IPFS via Pinata (permanent)</div>
            <div className="text-slate-600">→ Verified with blockchain tamper detection</div>
          </div>
          <Link to="/login" className="btn-primary w-full flex items-center justify-center gap-2">Back to Login</Link>
        </div>
      </div>
    </div>
  );

  // ── Form ──
  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background:'#080c14' }}>
      <div className="w-full max-w-lg">

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl mb-4"
            style={{ background:'linear-gradient(135deg,#1e90ff,#003b8c)', boxShadow:'0 0 24px rgba(30,144,255,0.3)' }}>
            <Shield size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-display font-bold text-white tracking-wider">REQUEST ACCESS</h1>
          <p className="text-slate-500 text-sm font-mono mt-1">Register for ChainGuard Evidence System</p>
        </div>

        {/* ── BLOCKCHAIN CONTEXT BANNER ── */}
        <div className="mb-4 p-4 rounded-xl" style={{ background:'linear-gradient(135deg,rgba(0,212,255,0.07),rgba(30,144,255,0.04))', border:'1px solid rgba(0,212,255,0.25)' }}>
          <div className="flex items-center gap-2 mb-2">
            <Cpu size={14} style={{ color:'#00d4ff' }} />
            <span className="text-xs font-display font-bold text-white">Blockchain-Secured Evidence Platform</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs font-mono">
            {[
              { icon: Hash,  label:'SHA-256 Hashing',    desc:'Every file hashed', color:'#ffcc00' },
              { icon: Globe, label:'IPFS Storage',       desc:'Permanent & decentralised', color:'#1e90ff' },
              { icon: Cpu,   label:'Ethereum Blockchain', desc:'Tamper-proof record', color:'#00d4ff' },
            ].map(({ icon:Icon, label, desc, color }) => (
              <div key={label} className="p-2 rounded-lg text-center" style={{ background:`${color}08`, border:`1px solid ${color}18` }}>
                <Icon size={14} style={{ color }} className="mx-auto mb-1" />
                <div className="font-bold" style={{ color, fontSize:'10px' }}>{label}</div>
                <div className="text-slate-700 mt-0.5" style={{ fontSize:'9px' }}>{desc}</div>
              </div>
            ))}
          </div>
          <p className="text-xs font-mono text-slate-600 mt-2 text-center">
            Your evidence uploads will be permanently recorded on the Ethereum blockchain
          </p>
        </div>

        <div className="glass-card p-8">
          {error && (
            <div className="mb-5 p-3 rounded-lg flex items-start gap-2 text-sm" style={{ background:'rgba(255,51,102,0.08)', border:'1px solid rgba(255,51,102,0.3)' }}>
              <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
              <span className="text-red-400">{error}</span>
            </div>
          )}

          <div className="mb-5 p-3 rounded-lg text-xs font-mono" style={{ background:'rgba(255,204,0,0.05)', border:'1px solid rgba(255,204,0,0.2)', color:'#ffcc00' }}>
            ⚠️ New accounts require admin approval before you can login.
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Full Name *</label>
                <div className="relative">
                  <User size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input type="text" value={form.name} onChange={set('name')} placeholder="Officer Name" required className="input-field pl-9 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Badge Number</label>
                <input type="text" value={form.badgeNumber} onChange={set('badgeNumber')} placeholder="PD-12345" className="input-field text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Email Address *</label>
              <div className="relative">
                <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="email" value={form.email} onChange={set('email')} placeholder="officer@department.gov" required className="input-field pl-9 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Role *</label>
                <select value={form.role} onChange={set('role')} className="input-field text-sm">
                  <option value="POLICE">🚔 Police Officer</option>
                  <option value="FORENSIC">🔬 Forensic Expert</option>
                  <option value="AUDITOR">📋 Auditor</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Department</label>
                <input type="text" value={form.department} onChange={set('department')} placeholder="Homicide Division" className="input-field text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Password *</label>
                <div className="relative">
                  <Lock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input type="password" value={form.password} onChange={set('password')} placeholder="Min 6 characters" required className="input-field pl-9 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Confirm *</label>
                <div className="relative">
                  <Lock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input type="password" value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Repeat password" required className="input-field pl-9 text-sm" />
                </div>
              </div>
            </div>

            {/* MetaMask */}
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">
                MetaMask Wallet <span className="text-slate-600 normal-case">(Optional — enables wallet login)</span>
              </label>
              {form.walletAddress ? (
                <div className="flex items-center gap-2 p-3 rounded-lg" style={{ background:'rgba(0,255,136,0.05)', border:'1px solid rgba(0,255,136,0.2)' }}>
                  <CheckCircle size={14} style={{ color:'#00ff88', flexShrink:0 }} />
                  <span className="font-mono text-xs truncate" style={{ color:'#00ff88' }}>{form.walletAddress}</span>
                  <button type="button" onClick={() => setForm(f => ({ ...f, walletAddress:'' }))} className="ml-auto text-slate-500 hover:text-red-400 text-xs">✕</button>
                </div>
              ) : (
                <button type="button" onClick={connectWallet} disabled={connecting}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-mono transition-all"
                  style={{ background:'rgba(255,140,0,0.06)', border:'1px solid rgba(255,140,0,0.2)', color:'#ff9500' }}>
                  {connecting ? <><div className="spinner" style={{width:14,height:14}} /> Connecting...</> : <><span>🦊</span> Connect MetaMask</>}
                </button>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
              {loading ? <><div className="spinner" style={{width:16,height:16}} /> Submitting...</> : 'Submit Registration Request'}
            </button>
          </form>

          <div className="mt-5 pt-5 text-center" style={{ borderTop:'1px solid rgba(30,144,255,0.1)' }}>
            <p className="text-sm text-slate-500">Already have an account?{' '}
              <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium">Sign In</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
