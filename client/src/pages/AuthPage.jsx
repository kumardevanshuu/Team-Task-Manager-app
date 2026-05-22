import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CheckSquare, Eye, EyeOff } from 'lucide-react';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      if (mode === 'signup' && !form.name.trim()) { setError('Name is required'); setLoading(false); return; }
      mode === 'login' ? await login(form.email, form.password) : await signup(form.name, form.email, form.password);
      navigate('/');
    } catch (err) { setError(err.response?.data?.error || 'Something went wrong'); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="flex aic g2 mb3">
          <div className="logo-icon" style={{ background: "var(--accent)", boxShadow: "0 2px 12px rgba(37,99,235,.3)" }}><CheckSquare size={20} color="#fff" /></div>
          <div>
            <div className="logo-text" style={{ fontSize: '1.2rem', color: 'var(--text)' }}>Team Task Manager</div>
            <div className="txs td">Team Task Manager</div>
          </div>
        </div>
        <div className="mb3">
          <div className="fw7" style={{ fontSize: '1.1rem', marginBottom: '.2rem' }}>{mode === 'login' ? 'Welcome back' : 'Create account'}</div>
          <div className="tsm tm">{mode === 'login' ? 'Sign in to your workspace' : 'Get started for free'}</div>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit} className="flex col g3">
          {mode === 'signup' && <div className="fg"><label className="fl">Full Name</label><input placeholder="Jane Smith" value={form.name} onChange={set('name')} autoFocus /></div>}
          <div className="fg"><label className="fl">Email</label><input type="email" placeholder="you@company.com" value={form.email} onChange={set('email')} autoFocus={mode === 'login'} /></div>
          <div className="fg">
            <label className="fl">Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showPw ? 'text' : 'password'} placeholder={mode === 'signup' ? 'Min. 6 characters' : '••••••••'} value={form.password} onChange={set('password')} style={{ paddingRight: '2.5rem' }} />
              <button type="button" onClick={() => setShowPw(s => !s)} style={{ position: 'absolute', right: '.65rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text3)', display: 'flex', cursor: 'pointer' }}>{showPw ? <EyeOff size={15} /> : <Eye size={15} />}</button>
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
            {loading ? <><div className="spin" style={{ width: 15, height: 15, borderColor: 'rgba(255,255,255,.3)', borderTopColor: '#fff' }} /> Processing…</> : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        <div className="mt3" style={{ textAlign: 'center', fontSize: '.83rem', color: 'var(--text2)' }}>
          {mode === 'login' ? <>No account? <button onClick={() => { setMode('signup'); setError(''); }} style={{ color: 'var(--accent2)', background: 'none', border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: '.83rem' }}>Sign up</button></> : <>Have an account? <button onClick={() => { setMode('login'); setError(''); }} style={{ color: 'var(--accent2)', background: 'none', border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: '.83rem' }}>Sign in</button></>}
        </div>
        {mode === 'login' && <div className="mt3" style={{ fontSize: '.75rem', color: 'var(--text3)', background: 'var(--bg3)', padding: '.7rem', borderRadius: 'var(--r-sm)' }}>💡 First registered user automatically becomes <strong style={{ color: 'var(--text2)' }}>Admin</strong></div>}
      </div>
    </div>
  );
}

