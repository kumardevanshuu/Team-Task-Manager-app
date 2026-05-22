import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import './index.css';
import AuthPage from './pages/AuthPage';
import Shell from './components/Shell';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Users from './pages/Users';
import Profile from './pages/Profile';

const Guard = ({ children }) => { const { user, loading } = useAuth(); if (loading) return <div className="loading"><div className="spin" /><span>Loading…</span></div>; return user ? children : <Navigate to="/login" replace />; };
const Admin = ({ children }) => { const { user } = useAuth(); return user?.role === 'admin' ? children : <Navigate to="/" replace />; };

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/" element={<Guard><Shell /></Guard>}>
            <Route index element={<Dashboard />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:id" element={<ProjectDetail />} />
            <Route path="users" element={<Admin><Users /></Admin>} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
