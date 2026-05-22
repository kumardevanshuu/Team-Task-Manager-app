import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAv } from '../components/Shell';
import api from '../utils/api';
import { format, isPast, formatDistanceToNow } from 'date-fns';
import { CheckSquare, Zap, AlertTriangle, FolderKanban, TrendingUp, ArrowRight } from 'lucide-react';

const PRI = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' };
const ACT = (action, meta) => {
  const m = (() => { try { return JSON.parse(meta || '{}'); } catch { return {}; } })();
  const map = { task_created: `created "${m.title}"`, task_updated: `updated "${m.title}"`, task_status_changed: `moved "${m.title}" → ${m.to?.replace('_', ' ')}`, task_deleted: `deleted "${m.title}"`, project_created: `created project "${m.name}"`, project_updated: `updated project`, member_added: `added ${m.name}`, comment_added: `commented on a task` };
  return map[action] || action;
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.get('/dashboard').then(r => setData(r.data)).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="loading"><div className="spin" /></div>;
  const sm = Object.fromEntries((data?.statsByStatus || []).map(s => [s.status, s.count]));
  const total = Object.values(sm).reduce((a, b) => a + b, 0);
  const done = sm.done || 0;
  const pct = total ? Math.round(done / total * 100) : 0;
  const h = new Date().getHours();
  const greet = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';

  return (
    <div>
      <div className="ph">
        <div><div className="ph-title">Good {greet}, {user?.name?.split(' ')[0]} 👋</div><div className="ph-sub">{format(new Date(), 'EEEE, MMMM d, yyyy')}</div></div>
      </div>
      <div className="pc">
        <div className="stats">
          {[
            { label: 'My Tasks', val: total, color: 'var(--accent2)', icon: <CheckSquare size={16} color="var(--accent)" />, sub: `${pct}% complete` },
            { label: 'In Progress', val: sm.in_progress || 0, color: 'var(--prog-c)', icon: <Zap size={16} color="var(--prog-c)" />, sub: 'Active now' },
            { label: 'Overdue', val: data?.overdue?.length || 0, color: 'var(--red)', icon: <AlertTriangle size={16} color="var(--red)" />, sub: 'Need attention' },
            { label: 'Projects', val: data?.myProjects?.length || 0, color: 'var(--green)', icon: <FolderKanban size={16} color="var(--green)" />, sub: 'Active' },
          ].map(s => (
            <div key={s.label} className="stat">
              <div className="flex aic jcb mb1"><span className="stat-lbl">{s.label}</span>{s.icon}</div>
              <div className="stat-val" style={{ color: s.color }}>{s.val}</div>
              <div className="txs td mt1">{s.sub}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.25rem', alignItems: 'start' }}>
          <div className="flex col g3">
            {data?.overdue?.length > 0 && (
              <div className="card" style={{ borderColor: 'rgba(239,68,68,.3)' }}>
                <div className="flex aic g2 mb2"><AlertTriangle size={15} color="var(--red)" /><span className="fw7" style={{ color: 'var(--red)' }}>Overdue</span><span className="badge badge-urgent">{data.overdue.length}</span></div>
                <div className="flex col g1">
                  {data.overdue.slice(0, 5).map(t => (
                    <div key={t.id} className="tc" onClick={() => navigate(`/projects/${t.project_id}`)} style={{ borderColor: 'rgba(239,68,68,.2)' }}>
                      <div className="flex aic jcb g2"><span className="fw6 tsm">{t.title}</span><span className={`badge badge-${t.priority}`}>{PRI[t.priority]}</span></div>
                      <div className="flex aic g1 mt1"><div style={{ width: 8, height: 8, borderRadius: '50%', background: t.project_color || 'var(--accent)' }} /><span className="txs td">{t.project_name}</span><span className="txs" style={{ color: 'var(--red)', marginLeft: 'auto' }}>{format(new Date(t.deadline), 'MMM d')}</span></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="card">
              <div className="flex aic jcb mb3"><div className="flex aic g2"><CheckSquare size={15} color="var(--accent)" /><span className="fw7">My Tasks</span></div><button onClick={() => navigate('/projects')} className="btn btn-ghost btn-sm">View all <ArrowRight size={12} /></button></div>
              {!data?.myTasks?.filter(t => t.status !== 'done').length ? (
                <div className="empty" style={{ padding: '1.5rem' }}><CheckSquare size={28} /><p>No tasks assigned yet.</p></div>
              ) : (
                <div className="flex col g1">
                  {data.myTasks.filter(t => t.status !== 'done').slice(0, 8).map(t => (
                    <div key={t.id} onClick={() => navigate(`/projects/${t.project_id}`)} className="tc flex aic g2">
                      <div className={`dot dot-${t.status}`} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="trunc fw6 tsm">{t.title}</div>
                        <div className="txs td">{t.project_name}</div>
                      </div>
                      <span className={`badge badge-${t.priority}`}>{PRI[t.priority]}</span>
                      {t.deadline && <span className="txs" style={{ color: isPast(new Date(t.deadline)) ? 'var(--red)' : 'var(--text3)', whiteSpace: 'nowrap' }}>{format(new Date(t.deadline), 'MMM d')}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="flex aic jcb mb3"><div className="flex aic g2"><FolderKanban size={15} color="var(--green)" /><span className="fw7">My Projects</span></div><button onClick={() => navigate('/projects')} className="btn btn-ghost btn-sm">View all <ArrowRight size={12} /></button></div>
              {!data?.myProjects?.length ? <div className="empty" style={{ padding: '1.5rem' }}><FolderKanban size={28} /><p>No projects yet.</p></div> : (
                <div className="g2c">
                  {data.myProjects.map(p => { const pp = p.task_count ? Math.round(p.done_count / p.task_count * 100) : 0; return (
                    <div key={p.id} className="card card-click" style={{ padding: '.9rem' }} onClick={() => navigate(`/projects/${p.id}`)}>
                      <div className="flex aic g1 mb1"><div style={{ width: 10, height: 10, borderRadius: '50%', background: p.color || 'var(--accent)' }} /><span className="trunc fw6 tsm">{p.name}</span></div>
                      <div className="txs td mb1">{p.task_count} tasks · {pp}% done</div>
                      <div className="prog"><div className="prog-fill" style={{ width: `${pp}%`, background: p.color || 'var(--accent)' }} /></div>
                    </div>
                  ); })}
                </div>
              )}
            </div>
          </div>

          <div className="flex col g3">
            <div className="card">
              <div className="flex aic g2 mb3"><TrendingUp size={15} color="var(--accent)" /><span className="fw7">Status Breakdown</span></div>
              {[{ k: 'todo', l: 'To Do', c: 'var(--todo-c)' }, { k: 'in_progress', l: 'In Progress', c: 'var(--prog-c)' }, { k: 'review', l: 'Review', c: 'var(--review-c)' }, { k: 'done', l: 'Done', c: 'var(--done-c)' }].map(({ k, l, c }) => {
                const cnt = sm[k] || 0; const p = total ? Math.round(cnt / total * 100) : 0;
                return <div key={k} className="mb2"><div className="flex jcb mb1"><span className="txs tm">{l}</span><span className="txs fw7" style={{ color: c }}>{cnt}</span></div><div className="prog"><div className="prog-fill" style={{ width: `${p}%`, background: c }} /></div></div>;
              })}
            </div>

            <div className="card">
              <div className="fw7 mb3 tsm">Recent Activity</div>
              {!data?.recentActivity?.length ? <div className="tsm td">No activity yet.</div> : (
                <div className="flex col g2">
                  {data.recentActivity.map(a => {
                    const av = getAv(a.user_avatar);
                    return (
                      <div key={a.id} className="flex g2" style={{ alignItems: 'flex-start' }}>
                        <div className="av av-sm" style={{ background: av.color || 'var(--bg4)', marginTop: 2 }}>{av.initials || a.user_name?.[0] || '?'}</div>
                        <div style={{ flex: 1 }}>
                          <div className="tsm" style={{ lineHeight: 1.4 }}><strong>{a.user_name}</strong> <span className="td">{ACT(a.action, a.meta)}</span></div>
                          <div className="txs td mt1">{a.project_name} · {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
