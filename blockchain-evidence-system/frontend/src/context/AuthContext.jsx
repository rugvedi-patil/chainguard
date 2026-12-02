import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Set default axios base URL
axios.defaults.baseURL = API_URL;

const interactiveDemo = import.meta.env.VITE_DEMO_MODE === 'true';

async function ensureWorkspace() {
  if (!interactiveDemo) return;

  let credential = sessionStorage.getItem('cg_workspace');
  const expires = Number(sessionStorage.getItem('cg_workspace_expiry'));

  if (!credential || !expires || expires <= Date.now()) {
    const response = await axios.post('/demo/session');

    credential = response.data.sessionToken;

    sessionStorage.setItem('cg_workspace', credential);
    sessionStorage.setItem(
      'cg_workspace_expiry',
      String(new Date(response.data.expiresAt).getTime())
    );
  }

  axios.defaults.headers.common['X-Demo-Session'] = credential;
}

if (interactiveDemo) {
  const credential = sessionStorage.getItem('cg_workspace');

  if (credential) {
    axios.defaults.headers.common['X-Demo-Session'] = credential;
  }
}


export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(sessionStorage.getItem('evidence_token'));
  const [loading, setLoading] = useState(true);

  // Set auth header on token change
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      sessionStorage.setItem('evidence_token', token);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      sessionStorage.removeItem('evidence_token');
    }
  }, [token]);

  // Load user on mount
  useEffect(() => {
    const loadUser = async () => {
      if (!token) { setLoading(false); return; }
      try {
        const res = await axios.get('/auth/me');
        setUser(res.data.user);
      } catch (err) {
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = useCallback(async (email, password) => {
    await ensureWorkspace();
    const res = await axios.post('/auth/login', { email, password });
    setToken(res.data.token);
    setUser(res.data.user);
    axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
    return res.data;
  }, []);


  const walletChallenge = useCallback(async (walletAddress) => {
    const res = await axios.post('/auth/wallet-challenge', {
      walletAddress
    });
    return res.data;
  }, []);

  const walletLogin = useCallback(async (walletAddress, signature, nonce) => {
    const res = await axios.post('/auth/wallet-login', { walletAddress, signature, nonce });
    setToken(res.data.token);
    setUser(res.data.user);
    axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
    return res.data;
  }, []);

  const register = useCallback(async (data) => {
    await ensureWorkspace();
    const res = await axios.post('/auth/register', data);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const hasRole = useCallback((...roles) => {
    return user && roles.includes(user.role);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, walletChallenge, walletLogin, register, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
