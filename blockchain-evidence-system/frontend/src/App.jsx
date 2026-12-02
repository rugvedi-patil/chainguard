import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Cases from './pages/Cases';
import CaseDetails from './pages/CaseDetails';
import UploadEvidence from './pages/UploadEvidence';
import EvidenceViewer from './pages/EvidenceViewer';
import AuditLogs from './pages/AuditLogs';
import AdminPanel from './pages/AdminPanel';
import BlockchainExplorer from './pages/BlockchainExplorer';
import Layout from './components/Layout';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: '#080c14' }}>
        <div className="text-center">
          <div className="spinner mx-auto mb-4" style={{ width: 40, height: 40 }} />
          <p className="text-slate-400 font-mono text-sm">Authenticating...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;

  return children;
};

const AppRoutes = () => {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: '#080c14' }}>
      <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
    </div>
  );

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register />} />

      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="cases" element={<Cases />} />
        <Route path="cases/:id" element={<CaseDetails />} />
        <Route path="cases/:id/upload" element={
          <ProtectedRoute roles={['ADMIN', 'POLICE']}>
            <UploadEvidence />
          </ProtectedRoute>
        } />
        <Route path="evidence/:id" element={<EvidenceViewer />} />
        <Route path="audit" element={
          <ProtectedRoute roles={['ADMIN', 'AUDITOR']}>
            <AuditLogs />
          </ProtectedRoute>
        } />
        <Route path="blockchain" element={
          <ProtectedRoute roles={['ADMIN', 'AUDITOR', 'FORENSIC']}>
            <BlockchainExplorer />
          </ProtectedRoute>
        } />
        <Route path="admin" element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminPanel />
          </ProtectedRoute>
        } />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
