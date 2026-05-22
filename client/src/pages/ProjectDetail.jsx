import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { getAv } from '../components/Shell';
import { format, isPast, formatDistanceToNow } from 'date-fns';
import { Plus, Settings, Users, Kanban, List, Search, X, ArrowLeft, Trash2, UserPlus, Clock, Check, Edit2, Send } from 'lucide-react';

const COLS = [{ k: 'todo', l: 'To Do', c: 'var(--todo-c)' }, { k: 'in_progress', l: 'In Progress', c: 'var(--prog-c)' }, { k: 'review', l: 'Review', c: 'var(--review-c)' }, { k: 'done', l: 'Done', c: 'var(--done-c)' }];
const PRI = [{ v: 'low', l: 'Low' }, { v: 'medium', l: 'Medium' }, { v: 'high', l: 'High' }, { v: 'urgent', l: 'Urgent' }];
const STS = [{ v: 'todo', l: 'To Do' }, { v: 'in_progress', l: 'In Progress' }, { v: 'review', l: 'Review' }, { v: 'done', l: 'Done' }];
const COLORS = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981','#3b82f6','#ef4444','#14b8a6','#f97316','#84cc16'];

function TaskModal({ taskId, projectId, members, onClose, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get(`/projects/${projectId}/tasks/${taskId}`).then(r => {
      setTask(r.data.task); setComments(r.data.comments);
      setForm({ title: r.data.task.title, description: r.data.task.description || '', status: r.data.task.status, priority: r.data.task.priority, assigneeId: r.data.task.assignee_id || '', deadline: r.data.task.deadline?.slice(0, 10) || '' });
    }).finally(() => setLoading(false));
  }, [taskId]);

  const saveAll = async () => {
    setSaving(true);
    try { const { data } = await api.patch(`/projects/${projectId}/tasks/${taskId}`, form); setTask(data.task); onUpdated?.(data.task); setEditing(false); }
    catch (e) { alert(e.response?.data?.error || 'Failed'); } finally { setSaving(false); }
  };
  const quickUpdate = async (field, val) => {
    try { const { data } = await api.patch(`/projects/${projectId}/tasks/${taskId}`, { [field]: val }); setTask(data.task); onUpdated?.(data.task); }
    catch {}
  };
  const deleteTask = async () => {
    if (!confirm('Delete this task?')) return;
    await api.delete(`/projects/${projectId}/tasks/${taskId}`);
    onDeleted?.(taskId); onClose();
  };
  const postComment = async e => {
    e.preventDefault(); if (!comment.trim()) return; setSubmitting(true);
    try { const { data } = await api.post(`/projects/${projectId}/tasks/${taskId}/comments`, { content: comment }); setComments(c => [...c, data.comment]); setComment(''); }
    catch {} finally { setSubmitting(false); }
  };
  const delComment = async id => { await api.delete(`/projects/${projectId}/tasks/${taskId}/comments/${id}`); setComments(c => c.filter(x => x.id !== id)); };

  const canEdit = user?.role === 'admin' || members?.find(m => m.id === user?.id)?.role === 'manager' || task?.reporter_id === user?.id || task?.assignee_id === user?.id;

  if (loading) return <div className="mo"><div className="md flex aic" style={{ justifyContent: 'center', minHeight: 180 }}><div className="spin" /></div></div>;

  return (
    <div className="mo" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="md md-lg">
        <div className="md-hdr">
          <div style={{ flex: 1, marginRight: '.75rem' }}>
            {editing ? <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} style={{ fontSize: '1rem', fontWeight: 700 }} autoFocus />
              : <div style={{ fontSize: '1rem', fontWeight: 700, lineHeight: 1.35 }}>{task?.title}</div>}
          </div>
          <div className="flex aic g1">
            {canEdit && (editing
              ? <button className="btn btn-primary btn-sm" onClick={saveAll} disabled={saving}>{saving ? <div className="spin" style={{ width: 12, height: 12 }} /> : <Check size={13} />} Save</button>
              : <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}><Edit2 size={13} /> Edit</button>
            )}
            {canEdit && <button className="btn btn-danger btn-sm" onClick={deleteTask}><Trash2 size={13} /></button>}
            <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={14} /></button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: '1.5rem' }}>
          <div>
            <div className="fg mb3">
              <label className="fl">Description</label>
              {editing ? <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={4} style={{ resize: 'vertical' }} placeholder="Add description…" />
                : <div style={{ fontSize: '.85rem', color: task?.description ? 'var(--text)' : 'var(--text3)', lineHeight: 1.6, background: 'var(--bg3)', padding: '.6rem .8rem', borderRadius: 'var(--r-sm)', minHeight: 60 }}>{task?.description || 'No description.'}</div>}
            </div>
            <hr className="divider" />
            <div className="fw6 tsm mb2">Comments ({comments.length})</div>
            <div className="flex col g2 mb3">
              {comments.map(c => { const av = getAv(c.user_avatar); return (
                <div key={c.id} className="flex g2" style={{ alignItems: 'flex-start' }}>
                  <div className="av av-sm" style={{ background: av.color || 'var(--bg4)', marginTop: 2 }}>{av.initials || c.user_name?.[0] || '?'}</div>
                  <div style={{ flex: 1 }}>
                    <div className="flex aic g2 mb1"><span className="tsm fw6">{c.user_name}</span><span className="txs td">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                      {(c.user_id === user?.id || user?.role === 'admin') && <button onClick={() => delComment(c.id)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', display: 'flex' }}><X size={12} /></button>}
                    </div>
                    <div className="tsm tm" style={{ lineHeight: 1.5 }}>{c.content}</div>
                  </div>
                </div>
              ); })}
            </div>
            <form onSubmit={postComment} className="flex g2">
              <input value={comment} onChange={e => setComment(e.target.value)} placeholder="Add a comment…" style={{ flex: 1 }} />
              <button type="submit" className="btn btn-primary btn-sm" disabled={submitting || !comment.trim()}><Send size={13} /></button>
            </form>
          </div>

          <div className="flex col g3">
            <div className="fg"><label className="fl">Status</label>
              {editing ? <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>{STS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
                : <select value={task?.status} onChange={e => quickUpdate('status', e.target.value)} disabled={!canEdit}>{STS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>}
            </div>
            <div className="fg"><label className="fl">Priority</label>
              {editing ? <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>{PRI.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
                : <span className={`badge badge-${task?.priority}`}>{PRI.find(p => p.v === task?.priority)?.l}</span>}
            </div>
            <div className="fg"><label className="fl">Assignee</label>
              {editing ? <select value={form.assigneeId} onChange={e => setForm(f => ({ ...f, assigneeId: e.target.value }))}><option value="">Unassigned</option>{members?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
                : <div className="flex aic g1 tsm">{task?.assignee_name ? <><div className="av av-sm" style={{ background: 'var(--accent)' }}>{task.assignee_name[0]}</div>{task.assignee_name}</> : <span className="td">Unassigned</span>}</div>}
            </div>
            <div className="fg"><label className="fl">Deadline</label>
              {editing ? <input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
                : <div className="tsm" style={{ color: task?.deadline ? 'var(--text)' : 'var(--text3)' }}>{task?.deadline ? format(new Date(task.deadline), 'MMM d, yyyy') : 'No deadline'}</div>}
            </div>
            <div className="fg"><label className="fl">Reporter</label><div className="tsm tm">{task?.reporter_name}</div></div>
            <div className="fg"><label className="fl">Created</label><div className="txs td">{task?.created_at ? format(new Date(task.created_at), 'MMM d, yyyy') : '—'}</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateTaskModal({ projectId, members, onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', assigneeId: '', deadline: '' });
  const [err, setErr] = useState(''); const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault(); if (!form.title.trim()) { setErr('Title required'); return; }
    setLoading(true);
    try { const { data } = await api.post(`/projects/${projectId}/tasks`, { ...form, assigneeId: form.assigneeId || null, deadline: form.deadline || null }); onCreated(data.task); onClose(); }
    catch (e) { setErr(e.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <div className="mo" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="md">
        <div className="md-hdr"><span className="md-title">New Task</span><button className="btn btn-ghost btn-sm" onClick={onClose}><X size={14} /></button></div>
        {err && <div className="alert alert-error">{err}</div>}
        <form onSubmit={submit} className="flex col g3">
          <div className="fg"><label className="fl">Title *</label><input placeholder="What needs to be done?" value={form.title} onChange={set('title')} autoFocus /></div>
          <div className="fg"><label className="fl">Description</label><textarea value={form.description} onChange={set('description')} rows={3} style={{ resize: 'vertical' }} placeholder="Add details…" /></div>
          <div className="fgrid">
            <div className="fg"><label className="fl">Priority</label><select value={form.priority} onChange={set('priority')}>{PRI.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select></div>
            <div className="fg"><label className="fl">Assignee</label><select value={form.assigneeId} onChange={set('assigneeId')}><option value="">Unassigned</option>{members?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
          </div>
          <div className="fg"><label className="fl">Deadline</label><input type="date" value={form.deadline} onChange={set('deadline')} /></div>
          <div className="md-foot" style={{ margin: 0, padding: 0, border: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? <div className="spin" style={{ width: 13, height: 13 }} /> : 'Create Task'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SettingsModal({ project, onClose, onUpdated, onDeleted }) {
  const [form, setForm] = useState({ name: project.name, description: project.description || '', status: project.status, color: project.color || '#6366f1', deadline: project.deadline?.slice(0, 10) || '' });
  const [saving, setSaving] = useState(false); const [err, setErr] = useState('');

  const save = async e => {
    e.preventDefault(); setSaving(true);
    try { const { data } = await api.patch(`/projects/${project.id}`, form); onUpdated(data.project); onClose(); }
    catch (e) { setErr(e.response?.data?.error || 'Failed'); } finally { setSaving(false); }
  };
  const del = async () => {
    if (!confirm(`Delete "${project.name}"? This deletes all tasks.`)) return;
    await api.delete(`/projects/${project.id}`); onDeleted(); onClose();
  };

  return (
    <div className="mo" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="md">
        <div className="md-hdr"><span className="md-title">Project Settings</span><button className="btn btn-ghost btn-sm" onClick={onClose}><X size={14} /></button></div>
        {err && <div className="alert alert-error">{err}</div>}
        <form onSubmit={save} className="flex col g3">
          <div className="fg"><label className="fl">Name</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div className="fg"><label className="fl">Description</label><textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} style={{ resize: 'vertical' }} /></div>
          <div className="fgrid">
            <div className="fg"><label className="fl">Status</label><select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}><option value="active">Active</option><option value="completed">Completed</option><option value="archived">Archived</option></select></div>
            <div className="fg"><label className="fl">Deadline</label><input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} /></div>
          </div>
          <div className="fg"><label className="fl">Color</label><div className="flex g1" style={{ flexWrap: 'wrap' }}>{COLORS.map(c => <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))} style={{ width: 26, height: 26, borderRadius: '50%', background: c, border: form.color === c ? '3px solid #fff' : '3px solid transparent', cursor: 'pointer', boxShadow: form.color === c ? `0 0 0 2px ${c}` : 'none' }} />)}</div></div>
          <div className="flex jcb aic" style={{ marginTop: '.5rem' }}>
            <button type="button" className="btn btn-danger btn-sm" onClick={del}><Trash2 size={13} /> Delete Project</button>
            <div className="flex g2"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? <div className="spin" style={{ width: 13, height: 13 }} /> : 'Save'}</button></div>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddMemberModal({ projectId, existingIds, onClose, onAdded }) {
  const [users, setUsers] = useState([]); const [search, setSearch] = useState(''); const [role, setRole] = useState('member');
  useEffect(() => { api.get('/users').then(r => setUsers(r.data.users.filter(u => !existingIds.includes(u.id)))); }, []);
  const filtered = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));
  const add = async uid => { try { await api.post(`/projects/${projectId}/members`, { userId: uid, role }); onAdded(); onClose(); } catch (e) { alert(e.response?.data?.error || 'Failed'); } };

  return (
    <div className="mo" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="md">
        <div className="md-hdr"><span className="md-title">Add Member</span><button className="btn btn-ghost btn-sm" onClick={onClose}><X size={14} /></button></div>
        <div className="fg mb3"><label className="fl">Role</label><select value={role} onChange={e => setRole(e.target.value)}><option value="member">Member</option><option value="manager">Manager</option></select></div>
        <input placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} className="mb2" autoFocus />
        <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '.35rem' }}>
          {filtered.length === 0 ? <div className="tsm td" style={{ padding: '1rem', textAlign: 'center' }}>No users found</div>
            : filtered.map(u => { const av = getAv(u.avatar); return (
              <div key={u.id} className="flex aic g2" style={{ padding: '.6rem', borderRadius: 'var(--r-sm)', background: 'var(--bg3)', cursor: 'pointer' }} onClick={() => add(u.id)}>
                <div className="av av-sm" style={{ background: av.color || 'var(--accent)' }}>{av.initials || u.name[0]}</div>
                <div style={{ flex: 1 }}><div className="tsm fw6">{u.name}</div><div className="txs td">{u.email}</div></div>
                <span className={`badge badge-${u.role}`}>{u.role}</span>
              </div>
            ); })}
        </div>
      </div>
    </div>
  );
}

export default function ProjectDetail() {
  const { id } = useParams(); const { user } = useAuth(); const navigate = useNavigate();
  const [project, setProject] = useState(null); const [members, setMembers] = useState([]); const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true); const [view, setView] = useState('board'); const [tab, setTab] = useState('tasks');
  const [search, setSearch] = useState(''); const [fAssignee, setFAssignee] = useState(''); const [fPriority, setFPriority] = useState('');
  const [showCreate, setShowCreate] = useState(false); const [showAddMember, setShowAddMember] = useState(false);
  const [showSettings, setShowSettings] = useState(false); const [activeTask, setActiveTask] = useState(null);

  const load = () => {
    Promise.all([api.get(`/projects/${id}`), api.get(`/projects/${id}/tasks`)]).then(([p, t]) => {
      setProject(p.data.project); setMembers(p.data.members); setTasks(t.data.tasks);
    }).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [id]);

  const isMgr = user?.role === 'admin' || members.find(m => m.id === user?.id)?.role === 'manager';
  const filtered = tasks.filter(t => (!search || t.title.toLowerCase().includes(search.toLowerCase())) && (!fAssignee || t.assignee_id === fAssignee) && (!fPriority || t.priority === fPriority));
  const byCol = k => filtered.filter(t => t.status === k);
  const total = tasks.length; const done = tasks.filter(t => t.status === 'done').length;
  const pct = total ? Math.round(done / total * 100) : 0;

  if (loading) return <div className="loading"><div className="spin" /></div>;
  if (!project) return <div className="empty"><p>Project not found.</p></div>;

  return (
    <div>
      <div className="ph">
        <div className="flex aic g2 f1">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')} style={{ marginTop: 4 }}><ArrowLeft size={14} /></button>
          <div style={{ flex: 1 }}>
            <div className="flex aic g2"><div style={{ width: 12, height: 12, borderRadius: '50%', background: project.color || 'var(--accent)' }} /><span className="ph-title">{project.name}</span><span className={`badge badge-${project.status}`} style={{ textTransform: 'capitalize' }}>{project.status}</span></div>
            {project.description && <div className="ph-sub mt1">{project.description}</div>}
            <div className="flex aic g3 mt2">
              <div className="flex aic g2" style={{ flex: 1, maxWidth: 220 }}>
                <div className="prog f1"><div className="prog-fill" style={{ width: `${pct}%`, background: project.color || 'var(--accent)' }} /></div>
                <span className="txs td">{pct}%</span>
              </div>
              <span className="txs td">{done}/{total} done</span>
              {project.deadline && <span className="txs td flex aic g1"><Clock size={11} />{format(new Date(project.deadline), 'MMM d, yyyy')}</span>}
            </div>
          </div>
        </div>
        {isMgr && <button className="btn btn-ghost btn-sm" onClick={() => setShowSettings(true)}><Settings size={14} /> Settings</button>}
      </div>

      <div className="tabs">
        {[{ k: 'tasks', l: 'Tasks', icon: <Kanban size={13} /> }, { k: 'members', l: `Members (${members.length})`, icon: <Users size={13} /> }].map(t => (
          <button key={t.k} onClick={() => setTab(t.k)} className={`tab${tab === t.k ? ' active' : ''}`}>{t.icon} {t.l}</button>
        ))}
      </div>

      <div className="pc">
        {tab === 'tasks' && (
          <>
            <div className="flex aic g2 mb4" style={{ flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 160, maxWidth: 260 }}>
                <Search size={13} style={{ position: 'absolute', left: '.65rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text3)' }} />
                <input placeholder="Search tasks…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2rem' }} />
              </div>
              <select value={fAssignee} onChange={e => setFAssignee(e.target.value)} style={{ width: 'auto' }}><option value="">All assignees</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              <select value={fPriority} onChange={e => setFPriority(e.target.value)} style={{ width: 'auto' }}><option value="">All priorities</option>{PRI.map(p => <option key={p.v} value={p.v}>{p.l}</option>)}</select>
              <div className="flex g1" style={{ marginLeft: 'auto' }}>
                <button className={`btn btn-sm ${view === 'board' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('board')}><Kanban size={13} /></button>
                <button className={`btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('list')}><List size={13} /></button>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}><Plus size={13} /> Add Task</button>
            </div>

            {view === 'board' && (
              <div className="board">
                {COLS.map(col => (
                  <div key={col.k} className="bcol">
                    <div className="bcol-hdr"><div className="flex aic g1"><div className="dot" style={{ background: col.c }} /><span className="bcol-title" style={{ color: col.c }}>{col.l}</span></div><span className="bcol-cnt">{byCol(col.k).length}</span></div>
                    {byCol(col.k).length === 0 ? <div className="txs td" style={{ textAlign: 'center', padding: '1.5rem 0' }}>Empty</div>
                      : byCol(col.k).map(t => { const av = getAv(t.assignee_avatar); const od = t.deadline && isPast(new Date(t.deadline)) && t.status !== 'done'; return (
                        <div key={t.id} className="tc" onClick={() => setActiveTask(t.id)}>
                          <div className="tc-title">{t.title}</div>
                          <div className="tc-meta">
                            <span className={`badge badge-${t.priority}`}>{PRI.find(p => p.v === t.priority)?.l}</span>
                            <div className="flex aic g1">
                              {t.deadline && <span className="txs" style={{ color: od ? 'var(--red)' : 'var(--text3)' }}><Clock size={10} style={{ display: 'inline', marginRight: 2 }} />{format(new Date(t.deadline), 'MMM d')}</span>}
                              {t.assignee_name && <div className="av av-sm" style={{ background: av.color || 'var(--accent)' }} title={t.assignee_name}>{av.initials || t.assignee_name[0]}</div>}
                            </div>
                          </div>
                        </div>
                      ); })}
                    <button onClick={() => setShowCreate(true)} style={{ display: 'flex', alignItems: 'center', gap: '.35rem', background: 'none', border: 'none', color: 'var(--text3)', fontSize: '.78rem', cursor: 'pointer', padding: '.45rem .25rem', marginTop: '.25rem', width: '100%' }}><Plus size={12} /> Add task</button>
                  </div>
                ))}
              </div>
            )}

            {view === 'list' && (
              <div className="card" style={{ padding: 0 }}>
                {filtered.length === 0 ? <div className="empty"><p>No tasks found.</p></div>
                  : <div className="tw"><table>
                    <thead><tr><th>Task</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Deadline</th></tr></thead>
                    <tbody>{filtered.map(t => { const od = t.deadline && isPast(new Date(t.deadline)) && t.status !== 'done'; return (
                      <tr key={t.id} onClick={() => setActiveTask(t.id)} style={{ cursor: 'pointer' }}>
                        <td className="fw6">{t.title}</td>
                        <td><span className={`badge badge-${t.status}`} style={{ textTransform: 'capitalize' }}>{t.status.replace('_', ' ')}</span></td>
                        <td><span className={`badge badge-${t.priority}`}>{PRI.find(p => p.v === t.priority)?.l}</span></td>
                        <td>{t.assignee_name || <span className="td">—</span>}</td>
                        <td style={{ color: od ? 'var(--red)' : 'inherit' }}>{t.deadline ? format(new Date(t.deadline), 'MMM d, yyyy') : '—'}</td>
                      </tr>
                    ); })}</tbody>
                  </table></div>}
              </div>
            )}
          </>
        )}

        {tab === 'members' && (
          <div>
            <div className="flex jcb aic mb3"><span className="fw6">{members.length} member{members.length !== 1 ? 's' : ''}</span>{isMgr && <button className="btn btn-primary btn-sm" onClick={() => setShowAddMember(true)}><UserPlus size={13} /> Add Member</button>}</div>
            <div className="card" style={{ padding: 0 }}>
              <table>
                <thead><tr><th>Member</th><th>Email</th><th>Role</th><th>Project Role</th><th>Joined</th>{isMgr && <th></th>}</tr></thead>
                <tbody>{members.map(m => { const av = getAv(m.avatar); return (
                  <tr key={m.id}>
                    <td><div className="flex aic g2"><div className="av av-sm" style={{ background: av.color || 'var(--accent)' }}>{av.initials || m.name[0]}</div><span className="fw6">{m.name}</span></div></td>
                    <td className="tm tsm">{m.email}</td>
                    <td><span className={`badge badge-${m.role === 'admin' ? 'admin' : 'member'}`}>{m.role}</span></td>
                    <td>{isMgr && m.id !== project.owner_id
                      ? <select value={m.role} onChange={async e => { await api.patch(`/projects/${id}/members/${m.id}`, { role: e.target.value }); setMembers(prev => prev.map(x => x.id === m.id ? { ...x, role: e.target.value } : x)); }} style={{ width: 'auto', padding: '.2rem .45rem' }}><option value="member">Member</option><option value="manager">Manager</option></select>
                      : <span className={`badge ${m.role === 'manager' ? 'badge-admin' : 'badge-member'}`}>{m.role}</span>}
                    </td>
                    <td className="td txs">{format(new Date(m.joined_at), 'MMM d, yyyy')}</td>
                    {isMgr && <td>{m.id !== project.owner_id && m.id !== user?.id && <button onClick={async () => { if (!confirm('Remove?')) return; await api.delete(`/projects/${id}/members/${m.id}`); setMembers(prev => prev.filter(x => x.id !== m.id)); }} className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }}><X size={13} /></button>}</td>}
                  </tr>
                ); })}</tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showCreate && <CreateTaskModal projectId={id} members={members} onClose={() => setShowCreate(false)} onCreated={t => setTasks(p => [t, ...p])} />}
      {activeTask && <TaskModal taskId={activeTask} projectId={id} members={members} onClose={() => setActiveTask(null)} onUpdated={t => setTasks(p => p.map(x => x.id === t.id ? t : x))} onDeleted={tid => setTasks(p => p.filter(x => x.id !== tid))} />}
      {showAddMember && <AddMemberModal projectId={id} existingIds={members.map(m => m.id)} onClose={() => setShowAddMember(false)} onAdded={load} />}
      {showSettings && <SettingsModal project={project} onClose={() => setShowSettings(false)} onUpdated={p => setProject(p)} onDeleted={() => navigate('/projects')} />}
    </div>
  );
}
