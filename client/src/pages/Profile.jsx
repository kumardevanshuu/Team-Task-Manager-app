import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAv } from '../components/Shell';
import api from '../utils/api';
import { User, Lock, Save } from 'lucide-react';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [nameForm, setNameForm] = useState({ name: user?.name || '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [nameMsg, setNameMsg] = useState(null);
  const [pwMsg, setPwMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const av = getAv(user?.avatar);

  const saveName = async e => {
    e.preventDefault(); setNameMsg(null); setSaving(true);
    try {
      const { data } = await api.patch('/auth/profile', { name: nameForm.name });
      setUser(data.user); localStorage.setItem('tf_user', JSON.stringify(data.user));
      setNameMsg({ type: 'success', text: 'Name updated!' });
    } catch (err) { setNameMsg({ type: 'error', text: err.response?.data?.error || 'Failed' }); }
    finally { setSaving(false); }
  };

  const savePw = async e => {
    e.preventDefault(); setPwMsg(null);
    if (pwForm.newPassword !== pwForm.confirm) { setPwMsg({ type: 'error', text: 'Passwords do not match' }); return; }
    setSavingPw(true);
    try {
      await api.patch('/auth/profile', { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwMsg({ type: 'success', text: 'Password changed!' });
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) { setPwMsg({ type: 'error', text: err.response?.data?.error || 'Failed' }); }
    finally { setSavingPw(false); }
  };

  return (
    <div>
      <div className="ph"><div><div className="ph-title">Profile</div><div className="ph-sub">Manage your account</div></div></div>
      <div className="pc" style={{ maxWidth: 580 }}>
        <div className="card flex aic g3 mb4">
          <div className="av av-lg" style={{ background: av.color || 'var(--accent)', width: 60, height: 60, fontSize: '1.2rem' }}>{av.initials || user?.name?.[0] || '?'}</div>
          <div><div className="fw7" style={{ fontSize: '1.05rem' }}>{user?.name}</div><div className="tsm tm">{user?.email}</div><span className={`badge badge-${user?.role} mt1`} style={{ display: 'inline-flex', marginTop: '.3rem', textTransform: 'capitalize' }}>{user?.role}</span></div>
        </div>

        <div className="card mb4">
          <div className="flex aic g2 mb3"><User size={15} color="var(--accent)" /><span className="fw7">Personal Info</span></div>
          {nameMsg && <div className={`alert alert-${nameMsg.type}`}>{nameMsg.text}</div>}
          <form onSubmit={saveName} className="flex col g3">
            <div className="fg"><label className="fl">Full Name</label><input value={nameForm.name} onChange={e => setNameForm({ name: e.target.value })} /></div>
            <div className="fg"><label className="fl">Email</label><input value={user?.email} disabled style={{ opacity: .55, cursor: 'not-allowed' }} /><span className="txs td">Email cannot be changed</span></div>
            <div><button type="submit" className="btn btn-primary" disabled={saving || !nameForm.name.trim()}>{saving ? <div className="spin" style={{ width: 13, height: 13 }} /> : <Save size={13} />} Save Changes</button></div>
          </form>
        </div>

        <div className="card">
          <div className="flex aic g2 mb3"><Lock size={15} color="var(--accent)" /><span className="fw7">Change Password</span></div>
          {pwMsg && <div className={`alert alert-${pwMsg.type}`}>{pwMsg.text}</div>}
          <form onSubmit={savePw} className="flex col g3">
            <div className="fg"><label className="fl">Current Password</label><input type="password" value={pwForm.currentPassword} onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))} placeholder="••••••••" /></div>
            <div className="fg"><label className="fl">New Password</label><input type="password" value={pwForm.newPassword} onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))} placeholder="Min. 6 characters" /></div>
            <div className="fg"><label className="fl">Confirm New Password</label><input type="password" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} placeholder="••••••••" /></div>
            <div><button type="submit" className="btn btn-primary" disabled={savingPw || !pwForm.currentPassword || !pwForm.newPassword}>{savingPw ? <div className="spin" style={{ width: 13, height: 13 }} /> : <Lock size={13} />} Change Password</button></div>
          </form>
        </div>
      </div>
    </div>
  );
}
