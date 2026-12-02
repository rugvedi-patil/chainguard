import DemoCredentials from '../components/DemoCredentials';
import AuthShell from '../components/AuthShell';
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
  const { login, walletChallenge, walletLogin } = useAuth();
  const navigate = useNavigate();

  const [tab,          setTab]          = useState('email'); // MetaMask is hero tab
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [showPass,     setShowPass]     = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [walletStep,   setWalletStep]   = useState(-1); // -1 = idle
  const [walletAddr,   setWalletAddr]   = useState('');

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
      setWalletStep(2);

      const challenge = await walletChallenge(addr);

      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [challenge.message, addr]
      });

      setWalletStep(3);
      await walletLogin(addr, signature, challenge.nonce);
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
    <AuthShell>
      <div className="cg-eyebrow">01 / Identity & access</div>

      <h2 className="cg-auth-title">Secure sign in</h2>
      <p className="cg-auth-subtitle">
        Authenticate to access your authorized workspace.
      </p>

      <div className="cg-auth-tabs">
        <button type="button" disabled={loading}
          aria-pressed={tab === 'email'}
          className={tab === 'email' ? 'active' : ''}
          onClick={() => {setTab('email');setError('');}}>
          <Mail size={17}/> Email credentials
        </button>

        <button type="button" disabled={loading}
          aria-pressed={tab === 'wallet'}
          className={tab === 'wallet' ? 'active' : ''}
          onClick={() => {setTab('wallet');setError('');setWalletStep(-1);}}>
          <Cpu size={17}/> MetaMask
        </button>
      </div>

      {error && <div className="cg-auth-error" role="alert">
        <AlertCircle size={17}/>{error}
      </div>}

      {tab === 'email' ? (
        <form onSubmit={handleEmailLogin} className="cg-auth-form">
          <label>
            Email address
            <input type="email" required autoComplete="username"
              value={email} onChange={e=>setEmail(e.target.value)}
              placeholder="name@department.example"/>
          </label>

          <label>
            Password
            <div className="cg-password">
              <input type={showPass?'text':'password'} required
                autoComplete="current-password"
                value={password}
                onChange={e=>setPassword(e.target.value)}
                placeholder="Enter your password"/>
              <button type="button"
                aria-label={showPass?'Hide password':'Show password'}
                onClick={()=>setShowPass(v=>!v)}>
                {showPass?<EyeOff size={18}/>:<Eye size={18}/>}
              </button>
            </div>
          </label>

          <button type="submit" className="cg-auth-submit" disabled={loading}>
            {loading?'Authenticating...':'Authenticate'}
            {loading?<Loader size={17} className="animate-spin"/>:<Lock size={17}/>}
          </button>
        <DemoCredentials onSelect={(email, password) => {
          setEmail(email);
          setPassword(password);
          setError('');
        }} />
</form>


      ) : (
        <div className="cg-wallet-panel">
          <div className="cg-wallet-symbol"><Cpu size={36}/></div>
          <h3>Cryptographic authentication</h3>
          <p>Sign a unique server-generated challenge using your registered MetaMask wallet.</p>

          {walletAddr && <div className="cg-wallet-address">{walletAddr}</div>}

          {walletStep >= 0 && <div className="cg-wallet-steps" aria-live="polite">
            {STEPS.map((step,i)=>(
              <div key={i} className={walletStep>=i?'active':''}>
                {walletStep>i || walletStep===4
                  ? <CheckCircle size={15}/>
                  : <span className="cg-step-dot"/>}
                {step.label}
              </div>
            ))}
          </div>}

          <button className="cg-auth-submit"
            disabled={loading || walletStep===4}
            onClick={handleWalletLogin}>
            {loading?'Authenticating...':'Connect & sign'}
            <Lock size={17}/>
          </button>
        </div>
      )}

      <div className="cg-auth-bottom">
        <p>Need an authorized account?</p>
        <Link to="/register">Request access <span>↗</span></Link>
      </div>
    </AuthShell>
  );
}
