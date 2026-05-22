const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { prepare } = require('../db/database');
const { authenticate, requireProjectAccess, requireProjectManager } = require('../middleware/auth');
const router = express.Router();

const log = (uid, pid, tid, action, meta = {}) => {
  try { prepare('INSERT INTO activity_log (id,user_id,project_id,task_id,action,meta) VALUES (?,?,?,?,?,?)').run(uuidv4(), uid, pid, tid, action, JSON.stringify(meta)); } catch {}
};

router.get('/', authenticate, (req, res) => {
  const base = `SELECT p.*,u.name as owner_name,u.avatar as owner_avatar,
    (SELECT COUNT(*) FROM tasks WHERE project_id=p.id) as task_count,
    (SELECT COUNT(*) FROM tasks WHERE project_id=p.id AND status='done') as done_count,
    (SELECT COUNT(*) FROM project_members WHERE project_id=p.id) as member_count
    FROM projects p JOIN users u ON p.owner_id=u.id`;
  const projects = req.user.role === 'admin'
    ? prepare(`${base} ORDER BY p.created_at DESC`).all()
    : prepare(`${base} JOIN project_members pm ON pm.project_id=p.id AND pm.user_id=? ORDER BY p.created_at DESC`).all(req.user.id);
  res.json({ projects });
});

router.post('/', authenticate, (req, res) => {
  const { name, description, color, deadline } = req.body;
  if (!name?.trim() || name.trim().length < 2) return res.status(400).json({ error: 'Name must be 2+ characters' });
  const id = uuidv4();
  prepare('INSERT INTO projects (id,name,description,color,deadline,owner_id) VALUES (?,?,?,?,?,?)').run(id, name.trim(), description||null, color||'#6366f1', deadline||null, req.user.id);
  prepare('INSERT INTO project_members (project_id,user_id,role) VALUES (?,?,?)').run(id, req.user.id, 'manager');
  log(req.user.id, id, null, 'project_created', { name });
  res.status(201).json({ project: prepare('SELECT * FROM projects WHERE id=?').get(id) });
});

router.get('/:id', authenticate, requireProjectAccess, (req, res) => {
  const members = prepare(`SELECT u.id,u.name,u.email,u.avatar,pm.role,pm.joined_at FROM project_members pm JOIN users u ON pm.user_id=u.id WHERE pm.project_id=?`).all(req.params.id);
  const taskStats = prepare(`SELECT status,COUNT(*) as count FROM tasks WHERE project_id=? GROUP BY status`).all(req.params.id);
  const overdueTasks = prepare(`SELECT COUNT(*) as count FROM tasks WHERE project_id=? AND deadline<datetime('now') AND status!='done'`).get(req.params.id)?.count || 0;
  const recentActivity = prepare(`SELECT al.*,u.name as user_name,u.avatar as user_avatar FROM activity_log al LEFT JOIN users u ON al.user_id=u.id WHERE al.project_id=? ORDER BY al.created_at DESC LIMIT 20`).all(req.params.id);
  res.json({ project: req.project, members, taskStats, overdueTasks, recentActivity });
});

router.patch('/:id', authenticate, requireProjectAccess, requireProjectManager, (req, res) => {
  const fields = { name:'name', description:'description', status:'status', color:'color', deadline:'deadline' };
  const updates = [], vals = [];
  Object.entries(fields).forEach(([k,col]) => { if (req.body[k] !== undefined) { updates.push(`${col}=?`); vals.push(req.body[k]||null); } });
  if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });
  updates.push("updated_at=datetime('now')"); vals.push(req.params.id);
  prepare(`UPDATE projects SET ${updates.join(',')} WHERE id=?`).run(...vals);
  log(req.user.id, req.params.id, null, 'project_updated');
  res.json({ project: prepare('SELECT * FROM projects WHERE id=?').get(req.params.id) });
});

router.delete('/:id', authenticate, requireProjectAccess, requireProjectManager, (req, res) => {
  prepare('DELETE FROM projects WHERE id=?').run(req.params.id);
  res.json({ message: 'Project deleted' });
});

router.post('/:id/members', authenticate, requireProjectAccess, requireProjectManager, (req, res) => {
  const { userId, role } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  const user = prepare('SELECT id,name FROM users WHERE id=?').get(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (prepare('SELECT 1 FROM project_members WHERE project_id=? AND user_id=?').get(req.params.id, userId)) return res.status(409).json({ error: 'Already a member' });
  prepare('INSERT INTO project_members (project_id,user_id,role) VALUES (?,?,?)').run(req.params.id, userId, role||'member');
  log(req.user.id, req.params.id, null, 'member_added', { name: user.name });
  res.status(201).json({ message: 'Member added' });
});

router.patch('/:projectId/members/:userId', authenticate, requireProjectAccess, requireProjectManager, (req, res) => {
  const { role } = req.body;
  if (!['manager','member'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  prepare('UPDATE project_members SET role=? WHERE project_id=? AND user_id=?').run(role, req.params.projectId, req.params.userId);
  res.json({ message: 'Role updated' });
});

router.delete('/:projectId/members/:userId', authenticate, requireProjectAccess, requireProjectManager, (req, res) => {
  if (req.params.userId === req.project.owner_id) return res.status(400).json({ error: 'Cannot remove owner' });
  prepare('DELETE FROM project_members WHERE project_id=? AND user_id=?').run(req.params.projectId, req.params.userId);
  res.json({ message: 'Member removed' });
});

module.exports = router;
