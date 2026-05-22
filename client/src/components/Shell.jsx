import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, FolderKanban, Users, User, LogOut, CheckSquare } from 'lucide-react';

export const getAv = (avatarStr) => { try { return JSON.parse(avatarStr || '{}'); } catch { return {}; } };

export const Avatar = ({ user, size = 'md' }) => {
  const av = getAv(user?.avatar);
  return <div className={`av av-${size}`} style={{ background: av.color || '#6366f1' }}>{av.initials || user?.name?.[0]?.toUpperCase() || '?'}</div>;
};

export default function Shell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon"><CheckSquare size={16} color="#fff" /></div>
          <span className="logo-text">Team Task Manager</span>
        </div>
        <nav>
          <div className="nav-label">Main</div>
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><LayoutDashboard size={15} /> Dashboard</NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><FolderKanban size={15} /> Projects</NavLink>
          {user?.role === 'admin' && <>
            <div className="nav-label" style={{ marginTop: '.5rem' }}>Admin</div>
            <NavLink to="/users" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Users size={15} /> Users</NavLink>
          </>}
          <div className="nav-label" style={{ marginTop: '.5rem' }}>Account</div>
          <NavLink to="/profile" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><User size={15} /> Profile</NavLink>
          <button className="nav-link" onClick={() => { logout(); navigate('/login'); }} style={{ color: 'var(--red)' }}><LogOut size={15} /> Logout</button>
        </nav>
        <div className="sidebar-user">
          <Avatar user={user} size="sm" />
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">{user?.role}</div>
          </div>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
