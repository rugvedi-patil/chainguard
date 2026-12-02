import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, Eye, EyeOff, AlertCircle, Loader, CheckCircle, Cpu, Hash, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STEPS = [
  { label: 'Requesting wallet access...', icon: '🦊' },
  { label: 'Generating challenge message...', icon: '📝' },
  { label: 'Waiting for signature...', icon: '✍️' },
  { label: 'Verifying on server...', icon: '🔐' },
  { label: 'Authenticated!', icon: '✅' },
];

export default function Login() {
  const { login, walletLogin } = useAuth();
  const navigate = useNavigate();

  const [tab,          setTab]          = useState('wallet'); // MetaMask is hero tab
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [showPass,     setShowPass]     = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [walletStep,   setWalletStep]   = useState(-1); // -1 = idle
  const [walletAddr,   setWalletAddr]   = useState('');
  const [blockNumber,  setBlockNumber]  = useState(null);

  // live block ticker in background
  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await window.fetch('http://127.0.0.1:8545', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({jsonrpc:'2.0',method:'eth_blockNumber',params:[],id:1}),
          signal: AbortSignal.timeout(1500)
        });
        const d = await res.json();
        setBlockNumber(parseInt(d.result, 16));
      } catch {}
    };
    fetch();
    const iv = setInterval(fetch, 4000);
    return () => clearInterval(iv);
  }, []);

  const handleEmailLogin = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(email, password); navigate('/dashboard'); }
    catch (err) {
      const isPending = err.response?.data?.pendingApproval || err.response?.status === 403;
      setError(isPending ? '⏳ Account pending admin approval. Contact your administrator.' : err.response?.data?.error || 'Login failed.');
    } finally { setLoading(false); }
  };

  const handleWalletLogin = async () => {
    setError(''); setLoading(true); setWalletStep(0);
    try {
      if (!window.ethereum) throw new Error('MetaMask not installed. Please install the MetaMask extension.');
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const addr = accounts[0]; setWalletAddr(addr); setWalletStep(1);
      const message = `ChainGuard Evidence System Authentication\nWallet: ${addr}\nTimestamp: ${Date.now()}`;
      setWalletStep(2);
      const signature = await window.ethereum.request({ method: 'personal_sign', params: [message, addr] });
      setWalletStep(3);
      await walletLogin(addr, signature, message);
      setWalletStep(4);
      setTimeout(() => navigate('/dashboard'), 600);
    } catch (err) {
      setWalletStep(-1);
      if (err.code === 4001) setError('Signature rejected by user.');
      else {
        const isPending = err.response?.data?.pendingApproval || err.response?.status === 403;
        setError(isPending ? '⏳ Account pending admin approval.' : err.response?.data?.error || err.message || 'Wallet login failed.');
      }
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen grid-bg flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(135deg,#06090f 0%,#080c14 50%,#0a0e1a 100%)' }}>

      {/* background glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-5" style={{ background:'radial-gradient(circle,#1e90ff,transparent)', filter:'blur(60px)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full opacity-5" style={{ background:'radial-gradient(circle,#00d4ff,transparent)', filter:'blur(60px)' }} />
      </div>

      <div className="w-full max-w-md relative z-10">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ background:'linear-gradient(135deg,#1e90ff,#003b8c)', boxShadow:'0 0 30px rgba(30,144,255,0.35)' }}>
            <Shield size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white tracking-wider">CHAINGUARD</h1>
          <p className="text-slate-500 text-sm font-mono mt-1">Blockchain Evidence Management System</p>
          {blockNumber !== null && (
            <div className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full text-xs font-mono"
              style={{ background:'rgba(0,212,255,0.08)', border:'1px solid rgba(0,212,255,0.2)', color:'#00d4ff' }}>
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Ethereum Block #{blockNumber}
            </div>
          )}
        </div>

        {/* Card */}
        <div className="glass-card p-8">

          {/* Tab switcher */}
          <div className="flex rounded-xl mb-6 p-1 gap-1"
            style={{ background:'rgba(0,0,0,0.3)', border:'1px solid rgba(255,255,255,0.07)' }}>

            {/* MetaMask tab — hero style */}
            <button onClick={() => { setTab('wallet'); setError(''); setWalletStep(-1); }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-display font-medium transition-all"
              style={tab === 'wallet'
                ? { background:'linear-gradient(135deg,rgba(255,140,0,0.25),rgba(255,100,0,0.15))', color:'#ff9500', border:'1px solid rgba(255,140,0,0.4)' }
                : { color:'#64748b' }}>
              <span className="text-base">🦊</span> MetaMask
              {tab === 'wallet' && <span className="text-xs px-1.5 py-0.5 rounded font-mono" style={{ background:'rgba(255,140,0,0.15)', color:'#ffb347', border:'1px solid rgba(255,140,0,0.25)' }}>RECOMMENDED</span>}
            </button>

            {/* Email tab */}
            <button onClick={() => { setTab('email'); setError(''); }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-display font-medium transition-all"
              style={tab === 'email'
                ? { background:'rgba(30,144,255,0.12)', color:'#1e90ff', border:'1px solid rgba(30,144,255,0.3)' }
                : { color:'#64748b' }}>
              <Mail size={14} /> Email
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 rounded-lg flex items-start gap-2 text-sm"
              style={{ background:'rgba(255,51,102,0.1)', border:'1px solid rgba(255,51,102,0.3)' }}>
              <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
              <span className="text-red-400">{error}</span>
            </div>
          )}

          {/* ── MetaMask Tab ── */}
          {tab === 'wallet' && (
            <div className="space-y-4">

              {/* big wallet visual */}
              <div className="relative p-6 rounded-2xl text-center overflow-hidden"
                style={{ background:'linear-gradient(135deg,rgba(255,140,0,0.08),rgba(255,60,0,0.05))', border:'2px solid rgba(255,140,0,0.25)' }}>
                {/* animated rings */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  {[1,2,3].map(i => (
                    <div key={i} className="absolute rounded-full opacity-10"
                      style={{ width: 60+i*40, height: 60+i*40, border:'1px solid #ff9500',
                        animation: `pulse ${1.5+i*0.5}s ease-in-out infinite ${i*0.3}s` }} />
                  ))}
                </div>
                <div className="text-5xl mb-3 relative z-10">🦊</div>
                <p className="text-white font-display font-bold text-sm relative z-10">Connect MetaMask Wallet</p>
                <p className="text-slate-500 text-xs mt-1 font-mono relative z-10">Cryptographic signature authentication</p>
                {walletAddr && (
                  <div className="mt-3 px-3 py-1.5 rounded-lg inline-block relative z-10"
                    style={{ background:'rgba(0,255,136,0.08)', border:'1px solid rgba(0,255,136,0.25)' }}>
                    <span className="text-xs font-mono text-green-400">
                      ✓ {walletAddr.slice(0,8)}...{walletAddr.slice(-6)}
                    </span>
                  </div>
                )}
              </div>

              {/* step-by-step progress */}
              {walletStep >= 0 && (
                <div className="space-y-2">
                  {STEPS.map((s, i) => {
                    const done = walletStep > i;
                    const active = walletStep === i;
                    return (
                      <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg transition-all"
                        style={{
                          background: active ? 'rgba(255,140,0,0.08)' : done ? 'rgba(0,255,136,0.04)' : 'rgba(255,255,255,0.02)',
                          border: `1px solid ${active ? 'rgba(255,140,0,0.3)' : done ? 'rgba(0,255,136,0.2)' : 'rgba(255,255,255,0.05)'}`,
                          opacity: (!active && !done) ? 0.4 : 1
                        }}>
                        <span className="text-base">{s.icon}</span>
                        <span className="text-xs font-mono flex-1"
                          style={{ color: done ? '#4ade80' : active ? '#ff9500' : '#64748b' }}>
                          {s.label}
                        </span>
                        {done && <CheckCircle size={13} className="text-green-400" />}
                        {active && <Loader size={13} className="animate-spin text-orange-400" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* how it works */}
              {walletStep < 0 && (
                <div className="p-3 rounded-lg text-xs font-mono space-y-1"
                  style={{ background:'rgba(0,0,0,0.25)', border:'1px solid rgba(255,255,255,0.06)' }}>
                  <div className="text-slate-500 mb-2">How wallet auth works:</div>
                  <div className="text-slate-600">1. MetaMask asks you to connect</div>
                  <div className="text-slate-600">2. Server generates a unique challenge</div>
                  <div className="text-slate-600">3. You sign it with your private key</div>
                  <div className="text-slate-600">4. Server verifies via <span className="text-cyan-600">ethers.verifyMessage()</span></div>
                  <div className="text-green-700">✓ No password sent over network</div>
                </div>
              )}

              <button onClick={handleWalletLogin} disabled={loading || walletStep >= 0}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-display font-bold text-sm transition-all"
                style={{ background: loading ? 'rgba(255,140,0,0.15)' : 'linear-gradient(135deg,#ff9500,#e65c00)', color:'white', boxShadow: loading ? 'none' : '0 0 20px rgba(255,149,0,0.3)' }}>
                {loading ? <><Loader size={16} className="animate-spin" /> Authenticating...</> : <><span>🦊</span> Connect & Sign</>}
              </button>
            </div>
          )}

          {/* ── Email Tab ── */}
          {tab === 'email' && (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="officer@police.gov" required className="input-field pl-10" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-2 uppercase tracking-wider">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••" required className="input-field pl-10 pr-10" />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="p-3 rounded-lg text-xs" style={{ background:'rgba(30,144,255,0.05)', border:'1px solid rgba(30,144,255,0.15)' }}>
                <span className="text-slate-500 font-mono">Admin: </span>
                <span className="text-slate-400 font-mono">admin@evidence.gov / [configured administrator password]</span>
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
                {loading ? <><div className="spinner" /> Authenticating...</> : 'Sign In'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5" style={{ borderTop:'1px solid rgba(30,144,255,0.1)' }}>
            <p className="text-center text-sm text-slate-500">
              Don't have an account?{' '}
              <Link to="/register" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">Request Access</Link>
            </p>
          </div>
        </div>

        {/* bottom blockchain strip */}
        <div className="mt-4 flex items-center justify-center gap-4 text-xs font-mono text-slate-700">
          {[{ icon: Hash, label:'SHA-256' }, { icon: Globe, label:'IPFS' }, { icon: Cpu, label:'Ethereum' }].map(({ icon:Icon, label }) => (
            <div key={label} className="flex items-center gap-1"><Icon size={10} /> {label}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
