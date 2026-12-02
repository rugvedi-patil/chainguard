import axios from 'axios';
import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Shield, LayoutDashboard, FolderOpen, ClipboardList,
  Settings, LogOut, Menu, X, ChevronRight, Wifi, WifiOff, Cpu
} from 'lucide-react';

const navItems = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard',          roles: ['ADMIN','POLICE','FORENSIC','AUDITOR'] },
  { to: '/cases',      icon: FolderOpen,      label: 'Cases',               roles: ['ADMIN','POLICE','FORENSIC','AUDITOR'] },
  { to: '/blockchain', icon: Cpu,             label: 'Blockchain Explorer', roles: ['ADMIN','AUDITOR','FORENSIC'] },
  { to: '/audit',      icon: ClipboardList,   label: 'Audit Logs',          roles: ['ADMIN','AUDITOR'] },
  { to: '/admin',      icon: Settings,        label: 'Admin Panel',         roles: ['ADMIN'] },
];

const roleBadgeClass = { ADMIN:'role-admin', POLICE:'role-police', FORENSIC:'role-forensic', AUDITOR:'role-auditor' };

export default function Layout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [blockNumber, setBlockNumber] = useState(null);
  const [chainConnected, setChainConnected] = useState(false);

  // poll for live block number from Hardhat node
  useEffect(() => {
    let interval;
    const fetchBlock = async () => {
      try {
        const { data } = await axios.get('/network/status', {
          timeout: 10000
        });
        setBlockNumber(data.blockNumber ?? null);
        setChainConnected(data.online === true);
      } catch {
        setChainConnected(false);
      }
    };
    fetchBlock();
    interval = setInterval(fetchBlock, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };
  const filteredNav = navItems.filter(item => item.roles.some(r => hasRole(r)));

  return (
    <div className="flex min-h-screen" style={{ background: '#050F0B' }}>
      {mobileOpen && <div className="fixed inset-0 bg-black/60 z-20 lg:hidden" onClick={() => setMobileOpen(false)} />}

      <aside className={`fixed top-0 left-0 h-full z-30 transition-all duration-300 flex flex-col ${collapsed ? 'w-16' : 'w-64'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{ background: 'linear-gradient(180deg,#091B13 0%,#050F0B 100%)', borderRight: '1px solid rgba(121,172,139,0.15)' }}>

        {/* Logo */}
        <div className="flex items-center gap-3 p-4 h-16" style={{ borderBottom: '1px solid rgba(121,172,139,0.1)' }}>
          <div className="flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#79AC8B,#254536)' }}>
            <Shield size={18} className="text-white" />
          </div>
          {!collapsed && (
            <div>
              <div className="text-white font-display font-bold text-lg leading-none tracking-wide">CHAINGUARD</div>
              <div className="text-xs text-slate-500 font-mono mt-0.5">Evidence System</div>
            </div>
          )}
        </div>

        {/* Live blockchain status — THE KEY ADDITION */}
        {!collapsed && (
          <div className="mx-3 mt-3 p-3 rounded-lg" style={{
            background: chainConnected ? 'rgba(117,183,152,0.04)' : 'rgba(213,138,128,0.04)',
            border: `1px solid ${chainConnected ? 'rgba(117,183,152,0.2)' : 'rgba(213,138,128,0.2)'}`
          }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                {chainConnected
                  ? <Wifi size={10} className="text-green-400" />
                  : <WifiOff size={10} className="text-red-400" />}
                <span className="font-mono" style={{ color: chainConnected ? '#79AC8B' : '#D58A80' }}>
                  {chainConnected ? 'BLOCKCHAIN ONLINE' : 'NODE OFFLINE'}
                </span>
              </div>
              {chainConnected && blockNumber !== null && (
                <span className="text-xs font-mono text-emerald-500">#{blockNumber}</span>
              )}
            </div>
            {chainConnected && (
              <div className="text-xs font-mono text-slate-700 mt-1">Ethereum Sepolia  •  Chain 11155111</div>
            )}
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 p-3 mt-2 space-y-1">
          {filteredNav.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${isActive ? 'sidebar-active' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}>
              <Icon size={17} className="flex-shrink-0" />
              {!collapsed && <span className="font-display font-medium text-sm tracking-wide">{({
      POLICE: {
        Dashboard: 'Investigation Command',
        Cases: 'Assigned Investigations'
      },
      FORENSIC: {
        Dashboard: 'Integrity Laboratory',
        Cases: 'Examination Cases'
      },
      AUDITOR: {
        Dashboard: 'Compliance Observatory',
        Cases: 'Case Register',
        'Audit Logs': 'Compliance Records'
      }
    }[user?.role]?.[label]) || label}</span>}
              {!collapsed && <ChevronRight size={12} className="ml-auto opacity-0 group-hover:opacity-50" />}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-3" style={{ borderTop: '1px solid rgba(121,172,139,0.1)' }}>
          {!collapsed ? (
            <div className="glass-card p-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg,#79AC8B,#254536)' }}>
                  {user?.name?.[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">{user?.name}</div>
                  <div className="text-xs text-slate-500 truncate">{user?.email}</div>
                </div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded font-mono ${roleBadgeClass[user?.role]}`}>{user?.role}</span>
              <button onClick={handleLogout}
                className="mt-2 w-full flex items-center gap-2 text-xs text-slate-500 hover:text-red-400 transition-colors py-1">
                <LogOut size={12} />
    {import.meta.env.VITE_DEMO_MODE === 'true'
      ? 'Switch Role' : 'Sign Out'}
              </button>
            </div>
          ) : (
            <button onClick={handleLogout} className="w-full flex items-center justify-center p-2 text-slate-500 hover:text-red-400 transition-colors rounded-lg hover:bg-red-400/10">
              <LogOut size={16} />
            </button>
          )}
        </div>

        <button onClick={() => setCollapsed(c => !c)}
          className="hidden lg:flex absolute -right-3 top-5 w-6 h-6 rounded-full items-center justify-center text-slate-400 hover:text-white transition-colors"
          style={{ background: '#203D2D', border: '1px solid rgba(121,172,139,0.3)' }}>
          {collapsed ? <ChevronRight size={12} /> : <X size={10} />}
        </button>
      </aside>

      <div className={`flex-1 transition-all duration-300 ${collapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="sticky top-0 z-10 h-16 flex items-center px-6 gap-4"
          style={{ background: 'rgba(5,15,11,0.92)', borderBottom: '1px solid rgba(121,172,139,0.1)', backdropFilter: 'blur(12px)' }}>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setMobileOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-3 ml-auto text-xs font-mono">
            {/* live block ticker in header */}
            {chainConnected && blockNumber !== null && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded"
                style={{ background: 'rgba(165,201,175,0.06)', border: '1px solid rgba(165,201,175,0.15)' }}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400">Block #{blockNumber}</span>
              </div>
            )}
            {user?.walletAddress ? (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded"
                style={{ background: 'rgba(121,172,139,0.06)', border: '1px solid rgba(121,172,139,0.15)' }}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-emerald-400">{user.walletAddress.slice(0,6)}...{user.walletAddress.slice(-4)}</span>
              </div>
            ) : (
              <span className="text-slate-600">No wallet linked</span>
            )}
          </div>
        </header>

        <main className="p-6 grid-bg min-h-[calc(100vh-64px)] page-enter">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
