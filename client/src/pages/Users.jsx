import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { getAv } from '../components/Shell';
import { format } from 'date-fns';
import { Users, Search, Trash2 } from 'lucide-react';

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => { api.get('/users').then(r => setUsers(r.data.users)).finally(() => setLoading(false)); }, []);

  const changeRole = async (uid, role) => {
    try { await api.patch(`/users/${uid}/role`, { role }); setUsers(p => p.map(u => u.id === uid ? { ...u, role } : u)); }
    catch (e) { alert(e.response?.data?.error || 'Failed'); }
  };

  const deleteUser = async (uid, name) => {
    if (!confirm(`Delete "${name}"?`)) return;
    try { await api.delete(`/users/${uid}`); setUsers(p => p.filter(u => u.id !== uid)); }
    catch (e) { alert(e.response?.data?.error || 'Failed'); }
  };

  const filtered = users.filter(u => (filter === 'all' || u.role === filter) && (u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())));

  const admins = users.filter(u => u.role === 'admin').length;
  const members = users.filter(u => u.role === 'member').length;

  return (
    <div>
      <div className="ph">
        <div><div className="ph-title">User Management</div><div className="ph-sub">{users.length} users · {admins} admin{admins !== 1 ? 's' : ''} · {members} member{members !== 1 ? 's' : ''}</div></div>
      </div>
      <div className="pc">
        <div className="stats mb4">
          <div className="stat"><div className="stat-lbl">Total Users</div><div className="stat-val" style={{ color: 'var(--accent2)' }}>{users.length}</div></div>
          <div className="stat"><div className="stat-lbl">Admins</div><div className="stat-val" style={{ color: 'var(--yellow)' }}>{admins}</div></div>
          <div className="stat"><div className="stat-lbl">Members</div><div className="stat-val" style={{ color: 'var(--blue)' }}>{members}</div></div>
        </div>

        <div className="flex aic g2 mb4" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 180, maxWidth: 300 }}>
            <Search size={13} style={{ position: 'absolute', left: '.7rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text3)' }} />
            <input placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.1rem' }} />
          </div>
          {['all','admin','member'].map(f => <button key={f} onClick={() => setFilter(f)} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`} style={{ textTransform: 'capitalize' }}>{f === 'all' ? 'All Roles' : f}</button>)}
        </div>

        {loading ? <div className="loading" style={{ height: '35vh' }}><div className="spin" /></div>
          : filtered.length === 0 ? <div className="empty"><Users size={44} /><div className="fw6 tm">No users found</div></div>
          : (
            <div className="card" style={{ padding: 0 }}>
              <div className="tw">
                <table>
                  <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th><th></th></tr></thead>
                  <tbody>{filtered.map(u => { const av = getAv(u.avatar); const isMe = u.id === me?.id; return (
                    <tr key={u.id}>
                      <td><div className="flex aic g2"><div className="av av-md" style={{ background: av.color || 'var(--accent)' }}>{av.initials || u.name[0]}</div><div><div className="fw6">{u.name}{isMe && <span className="badge badge-admin" style={{ marginLeft: '.4rem', fontSize: '.62rem', verticalAlign: 'middle' }}>You</span>}</div></div></div></td>
                      <td className="tm tsm">{u.email}</td>
                      <td>{isMe ? <span className={`badge badge-${u.role}`} style={{ textTransform: 'capitalize' }}>{u.role}</span>
                        : <select value={u.role} onChange={e => changeRole(u.id, e.target.value)} style={{ width: 'auto', padding: '.22rem .55rem', fontSize: '.78rem' }}><option value="member">Member</option><option value="admin">Admin</option></select>}
                      </td>
                      <td className="td txs">{u.created_at ? format(new Date(u.created_at), 'MMM d, yyyy') : '—'}</td>
                      <td>{!isMe && <button onClick={() => deleteUser(u.id, u.name)} className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }} title="Delete"><Trash2 size={13} /></button>}</td>
                    </tr>
                  ); })}</tbody>
                </table>
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
