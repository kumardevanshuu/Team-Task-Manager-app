import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { getAv } from '../components/Shell';
import { format } from 'date-fns';
import { Plus, FolderKanban, Search, X } from 'lucide-react';

const COLORS = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981','#3b82f6','#ef4444','#14b8a6','#f97316','#84cc16'];

function CreateModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', color: COLORS[0], deadline: '' });
  const [err, setErr] = useState(''); const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault(); if (!form.name.trim()) { setErr('Name required'); return; }
    setLoading(true);
    try { const { data } = await api.post('/projects', form); onCreated(data.project); onClose(); }
    catch (err) { setErr(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <div className="mo" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="md">
        <div className="md-hdr"><span className="md-title">New Project</span><button className="btn btn-ghost btn-sm" onClick={onClose}><X size={14} /></button></div>
        {err && <div className="alert alert-error">{err}</div>}
        <form onSubmit={submit} className="flex col g3">
          <div className="fg"><label className="fl">Project Name *</label><input placeholder="e.g. Website Redesign" value={form.name} onChange={set('name')} autoFocus /></div>
          <div className="fg"><label className="fl">Description</label><textarea placeholder="What's this project about?" value={form.description} onChange={set('description')} rows={3} style={{ resize: 'vertical' }} /></div>
          <div className="fg"><label className="fl">Color</label><div className="flex g1" style={{ flexWrap: 'wrap' }}>{COLORS.map(c => <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))} style={{ width: 26, height: 26, borderRadius: '50%', background: c, border: form.color === c ? '3px solid #fff' : '3px solid transparent', cursor: 'pointer', boxShadow: form.color === c ? `0 0 0 2px ${c}` : 'none' }} />)}</div></div>
          <div className="fg"><label className="fl">Deadline (optional)</label><input type="date" value={form.deadline} onChange={set('deadline')} /></div>
          <div className="md-foot" style={{ margin: 0, padding: 0, border: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? <div className="spin" style={{ width: 13, height: 13 }} /> : <><Plus size={14} /> Create</>}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => { api.get('/projects').then(r => setProjects(r.data.projects)).finally(() => setLoading(false)); }, []);

  const filtered = projects.filter(p => (filter === 'all' || p.status === filter) && p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="ph">
        <div><div className="ph-title">Projects</div><div className="ph-sub">{projects.length} total</div></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={15} /> New Project</button>
      </div>
      <div className="pc">
        <div className="flex aic g2 mb4" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
            <Search size={14} style={{ position: 'absolute', left: '.7rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text3)' }} />
            <input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.1rem' }} />
          </div>
          {['all','active','completed','archived'].map(f => <button key={f} onClick={() => setFilter(f)} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`} style={{ textTransform: 'capitalize' }}>{f === 'all' ? 'All' : f}</button>)}
        </div>

        {loading ? <div className="loading" style={{ height: '35vh' }}><div className="spin" /></div>
          : filtered.length === 0 ? <div className="empty"><FolderKanban size={44} /><div className="fw6 tm">{search ? 'No results' : 'No projects yet'}</div><p>{search ? 'Try different keywords.' : 'Create your first project.'}</p>{!search && <button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={14} /> New Project</button>}</div>
          : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '1rem' }}>
              {filtered.map(p => {
                const pct = p.task_count ? Math.round(p.done_count / p.task_count * 100) : 0;
                const av = getAv(p.owner_avatar);
                return (
                  <div key={p.id} className="card card-click" onClick={() => navigate(`/projects/${p.id}`)}>
                    <div className="flex aic g2 mb1">
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: p.color || 'var(--accent)' }} />
                      <span className="trunc fw7 f1">{p.name}</span>
                      <span className={`badge badge-${p.status}`} style={{ textTransform: 'capitalize', fontSize: '.66rem' }}>{p.status}</span>
                    </div>
                    {p.description && <p className="tsm tm mb2" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.5 }}>{p.description}</p>}
                    <div style={{ margin: '.75rem 0' }}>
                      <div className="flex jcb mb1"><span className="txs td">{p.done_count}/{p.task_count} tasks</span><span className="txs fw7" style={{ color: p.color || 'var(--accent)' }}>{pct}%</span></div>
                      <div className="prog"><div className="prog-fill" style={{ width: `${pct}%`, background: p.color || 'var(--accent)' }} /></div>
                    </div>
                    <div className="flex aic jcb">
                      <div className="flex aic g1"><div className="av av-sm" style={{ background: av.color || 'var(--bg4)' }}>{av.initials || p.owner_name?.[0] || '?'}</div><span className="txs td">{p.owner_name}</span></div>
                      <div className="txs td">{p.member_count} members{p.deadline ? ` · ${format(new Date(p.deadline), 'MMM d')}` : ''}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
      </div>
      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreated={p => setProjects(prev => [p, ...prev])} />}
    </div>
  );
}
