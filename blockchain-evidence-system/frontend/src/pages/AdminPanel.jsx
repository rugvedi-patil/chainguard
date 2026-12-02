import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Settings, Users, Plus, Shield, RefreshCw, AlertCircle, CheckCircle, Search } from 'lucide-react';

const ROLES = ['ADMIN', 'POLICE', 'FORENSIC', 'AUDITOR'];
const ROLE_COLOR = { ADMIN: 'role-admin', POLICE: 'role-police', FORENSIC: 'role-forensic', AUDITOR: 'role-auditor' };

const CreateUserModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({ name: '', email: '', password: '', walletAddress: '', role: 'POLICE', department: '', badgeNumber: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/admin/users', form);
      onCreated(res.data.user);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="glass-card w-full max-w-md p-6 animate-slideUp">
        <h2 className="font-display font-bold text-xl text-white mb-5 flex items-center gap-2">
          <Plus size={20} className="text-emerald-400" /> Create User Account
        </h2>
        {error && <div className="mb-4 p-3 rounded-lg text-sm text-red-400" style={{ background: 'rgba(213,138,128,0.1)', border: '1px solid rgba(213,138,128,0.3)' }}>{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Full Name *</label>
              <input type="text" value={form.name} onChange={set('name')} required className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Role *</label>
              <select value={form.role} onChange={set('role')} className="input-field text-sm">
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Email *</label>
            <input type="email" value={form.email} onChange={set('email')} required className="input-field text-sm" />
          </div>
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Password *</label>
            <input type="password" value={form.password} onChange={set('password')} required minLength={6} className="input-field text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Department</label>
              <input type="text" value={form.department} onChange={set('department')} className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Badge #</label>
              <input type="text" value={form.badgeNumber} onChange={set('badgeNumber')} className="input-field text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase tracking-wider">Wallet Address</label>
            <input type="text" value={form.walletAddress} onChange={set('walletAddress')} placeholder="0x..." className="input-field text-sm" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 text-sm">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 text-sm flex items-center justify-center gap-2">
              {loading ? <><div className="spinner" /> Creating...</> : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [actionLoading, setActionLoading] = useState({});
  const [message, setMessage] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = roleFilter ? { role: roleFilter } : {};
      const res = await axios.get('/admin/users', { params });
      setUsers(res.data.users || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, [roleFilter]);

  const handleRoleChange = async (userId, newRole) => {
    setActionLoading(prev => ({ ...prev, [userId + '_role']: true }));
    try {
      const res = await axios.put(`/admin/users/${userId}/role`, { role: newRole });
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, role: res.data.user.role } : u));
      setMessage('Role updated successfully');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update role');
    } finally {
      setActionLoading(prev => ({ ...prev, [userId + '_role']: false }));
    }
  };

  const handleToggleActive = async (userId) => {
    setActionLoading(prev => ({ ...prev, [userId + '_active']: true }));
    try {
      const res = await axios.put(`/admin/users/${userId}/toggle-active`);
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, isActive: res.data.user.isActive } : u));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to toggle user status');
    } finally {
      setActionLoading(prev => ({ ...prev, [userId + '_active']: false }));
    }
  };

  const filtered = users.filter(u =>
    !search ||
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <Settings size={24} className="text-emerald-400" /> Admin Panel
          </h1>
          <p className="text-slate-500 text-sm mt-1">User management and role assignment</p>
        </div>
        <div className="flex gap-3">
          <button onClick={loadUsers} className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Add User
          </button>
        </div>
      </div>

      {message && (
        <div className="flex items-center gap-2 p-3 rounded-lg text-sm text-green-400"
          style={{ background: 'rgba(117,183,152,0.08)', border: '1px solid rgba(117,183,152,0.25)' }}>
          <CheckCircle size={15} /> {message}
        </div>
      )}

      {/* Role summary */}
      <div className="grid grid-cols-4 gap-3">
        {ROLES.map(role => {
          const count = users.filter(u => u.role === role).length;
          return (
            <button key={role} onClick={() => setRoleFilter(roleFilter === role ? '' : role)}
              className={`glass-card p-4 text-center transition-all ${roleFilter === role ? 'glow-blue' : ''}`}
              style={roleFilter === role ? { border: '1px solid rgba(121,172,139,0.4)' } : {}}>
              <div className="text-xl font-display font-bold text-white">{count}</div>
              <span className={`text-xs px-2 py-0.5 rounded font-mono mt-1 inline-block ${ROLE_COLOR[role]}`}>{role}</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="relative max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search users..." className="input-field pl-9 text-sm" />
        </div>
      </div>

      {/* Users table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center"><div className="spinner mx-auto" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Badge</th>
                  <th>Department</th>
                  <th>Wallet</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(user => (
                  <tr key={user._id}>
                    <td>
                      <div>
                        <div className="font-medium text-white text-sm">{user.name}</div>
                        <div className="text-xs text-slate-500">{user.email}</div>
                      </div>
                    </td>
                    <td className="text-xs font-mono text-slate-500">{user.badgeNumber || '—'}</td>
                    <td className="text-xs text-slate-500">{user.department || '—'}</td>
                    <td className="text-xs font-mono text-emerald-400">
                      {user.walletAddress ? `${user.walletAddress.slice(0, 8)}...` : '—'}
                    </td>
                    <td>
                      <select
                        value={user.role}
                        onChange={e => handleRoleChange(user._id, e.target.value)}
                        disabled={actionLoading[user._id + '_role']}
                        className={`text-xs font-mono px-2 py-1 rounded cursor-pointer ${ROLE_COLOR[user.role]}`}
                        style={{ background: 'transparent', border: 'none', outline: 'none' }}>
                        {ROLES.map(r => <option key={r} value={r} style={{ background: '#091B13', color: '#DCE8DF' }}>{r}</option>)}
                      </select>
                    </td>
                    <td>
                      <span className={`text-xs font-mono ${user.isActive ? 'text-green-400' : 'text-red-400'}`}>
                        {user.isActive ? '● ACTIVE' : '○ INACTIVE'}
                      </span>
                    </td>
                    <td className="text-xs text-slate-600 font-mono">
                      {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleActive(user._id)}
                        disabled={actionLoading[user._id + '_active']}
                        className={`text-xs px-3 py-1 rounded transition-all font-mono ${user.isActive ? 'text-red-400 border border-red-400/30 hover:bg-red-400/10' : 'text-green-400 border border-green-400/30 hover:bg-green-400/10'}`}>
                        {actionLoading[user._id + '_active'] ? '...' : user.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <CreateUserModal
          onClose={() => setShowCreate(false)}
          onCreated={u => setUsers(prev => [u, ...prev])}
        />
      )}
    </div>
  );
}
