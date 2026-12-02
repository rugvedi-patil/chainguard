import AuthShell from '../components/AuthShell';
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
    if (form.password.length < 12) return setError('Password must be at least 12 characters');
    if (new TextEncoder().encode(form.password).length > 72) return setError('Password exceeds 72 bytes');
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

  if (success) return (
    <AuthShell register>
      <div className="cg-success">
        <Clock size={42}/>
        <div className="cg-eyebrow">Request received</div>
        <h2 className="cg-auth-title">Pending authorization</h2>
        <p>Your registration request has been submitted.
          An administrator must approve your account before you can sign in.</p>
        <div className="cg-request-summary">
          <p>Name: {form.name}</p>
          <p>Email: {form.email}</p>
          <p>Requested role: {form.role}</p>
        </div>
        <Link to="/login" className="cg-auth-submit">Return to sign in</Link>
      </div>
    </AuthShell>
  );

  return (
    <AuthShell register>
      <div className="cg-eyebrow">02 / Personnel onboarding</div>
      <h2 className="cg-auth-title">Request access</h2>
      <p className="cg-auth-subtitle">
        Submit your credentials for administrator authorization.
      </p>

      <div className="cg-approval-notice">
        <Clock size={18}/>
        All new accounts require administrator approval.
      </div>

      {error && <div className="cg-auth-error" role="alert">
        <AlertCircle size={17}/>{error}
      </div>}

      <form onSubmit={handleSubmit} className="cg-auth-form">


        <div className="cg-form-grid">
          <label>Full name
            <input required autoComplete="name" value={form.name}
              onChange={set('name')} placeholder="Full legal name"/>
          </label>

          <label>Badge number
            <input value={form.badgeNumber}
              onChange={set('badgeNumber')} placeholder="Personnel ID"/>
          </label>
        </div>

        <div className="cg-form-grid">
          <label>Email address
          <input required type="email" autoComplete="email"
            value={form.email} onChange={set('email')}
            placeholder="name@department.example"/>
        </label>

          <label>Department
            <input value={form.department}
              onChange={set('department')} placeholder="Department name"/>
          </label>
        </div>



        <div className="cg-form-grid">
          <label>Password
            <input required type="password" minLength={12}
              autoComplete="new-password" value={form.password}
              onChange={set('password')} placeholder="12+ characters"/>
          </label>

          <label>Confirm password
            <input required type="password" autoComplete="new-password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')} placeholder="Repeat password"/>
          </label>
        </div>



        <fieldset className="cg-role-fieldset">
          <legend>Requested role</legend>

          <div className="cg-role-options">
            {[
              {id:'POLICE', label:'Police Officer', code:'INV', Icon:Shield},
              {id:'FORENSIC', label:'Forensic Analyst', code:'DFR', Icon:Hash},
              {id:'AUDITOR', label:'Auditor', code:'AUD', Icon:CheckCircle}
            ].map(({id,label,code,Icon}) => (
              <button key={id} type="button"
                aria-pressed={form.role === id}
                className={`cg-role-option ${form.role === id ? 'selected' : ''}`}
                onClick={()=>setForm(f=>({...f,role:id}))}>
                <Icon size={19}/>
                <span>{label}</span>
                <small>{code}</small>
              </button>
            ))}
          </div>
        </fieldset>

        {form.walletAddress ? (
          <div className="cg-wallet-address">
            {form.walletAddress}
            <button type="button"
              onClick={()=>setForm(f=>({...f,walletAddress:''}))}>
              Remove
            </button>
          </div>
        ) : (
          <button type="button" className="cg-wallet-connect"
            disabled={connecting} onClick={connectWallet}>
            <Wallet size={17}/>
            {connecting?'Connecting...':'Associate MetaMask wallet (optional)'}
          </button>
        )}

        <button type="submit" className="cg-auth-submit" disabled={loading}>
          {loading?'Submitting...':'Submit access request'}
          <Lock size={16}/>
        </button>
      </form>

      <div className="cg-auth-bottom">
        <p>Already authorized?</p>
        <Link to="/login">Return to sign in ↗</Link>
      </div>
    </AuthShell>
  );
}
