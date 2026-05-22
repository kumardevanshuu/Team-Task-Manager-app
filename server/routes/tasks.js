const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { prepare } = require('../db/database');
const { authenticate, requireProjectAccess } = require('../middleware/auth');
const router = express.Router({ mergeParams: true });

const log = (uid, pid, tid, action, meta = {}) => {
  try { prepare('INSERT INTO activity_log (id,user_id,project_id,task_id,action,meta) VALUES (?,?,?,?,?,?)').run(uuidv4(), uid, pid, tid, action, JSON.stringify(meta)); } catch {}
};

const canModify = (req, task) =>
  req.user.role==='admin' || req.membership?.role==='manager' || task.reporter_id===req.user.id || task.assignee_id===req.user.id;

const taskSel = `SELECT t.*,u1.name as assignee_name,u1.avatar as assignee_avatar,u2.name as reporter_name,u2.avatar as reporter_avatar FROM tasks t LEFT JOIN users u1 ON t.assignee_id=u1.id LEFT JOIN users u2 ON t.reporter_id=u2.id`;

router.get('/', authenticate, requireProjectAccess, (req, res) => {
  const { status, priority, assignee, search } = req.query;
  let sql = `${taskSel} WHERE t.project_id=?`;
  const p = [req.params.projectId];
  if (status)   { sql += ' AND t.status=?';   p.push(status); }
  if (priority) { sql += ' AND t.priority=?'; p.push(priority); }
  if (assignee) { sql += ' AND t.assignee_id=?'; p.push(assignee); }
  if (search)   { sql += ' AND (t.title LIKE ? OR t.description LIKE ?)'; p.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY t.position ASC, t.created_at DESC';
  res.json({ tasks: prepare(sql).all(...p) });
});

router.post('/', authenticate, requireProjectAccess, (req, res) => {
  const { title, description, priority, assigneeId, deadline, tags } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: 'Title required' });
  if (assigneeId && !prepare('SELECT 1 FROM project_members WHERE project_id=? AND user_id=?').get(req.params.projectId, assigneeId) && req.user.role!=='admin')
    return res.status(400).json({ error: 'Assignee must be a project member' });
  const maxPos = prepare('SELECT MAX(position) as m FROM tasks WHERE project_id=?').get(req.params.projectId)?.m || 0;
  const id = uuidv4();
  prepare('INSERT INTO tasks (id,title,description,priority,project_id,assignee_id,reporter_id,deadline,tags,position) VALUES (?,?,?,?,?,?,?,?,?,?)').run(
    id, title.trim(), description||null, priority||'medium', req.params.projectId,
    assigneeId||null, req.user.id, deadline||null, JSON.stringify(tags||[]), maxPos+1
  );
  log(req.user.id, req.params.projectId, id, 'task_created', { title });
  res.status(201).json({ task: prepare(`${taskSel} WHERE t.id=?`).get(id) });
});

router.get('/:taskId', authenticate, requireProjectAccess, (req, res) => {
  const task = prepare(`${taskSel} WHERE t.id=? AND t.project_id=?`).get(req.params.taskId, req.params.projectId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const comments = prepare(`SELECT c.*,u.name as user_name,u.avatar as user_avatar FROM comments c JOIN users u ON c.user_id=u.id WHERE c.task_id=? ORDER BY c.created_at ASC`).all(req.params.taskId);
  res.json({ task, comments });
});

router.patch('/:taskId', authenticate, requireProjectAccess, (req, res) => {
  const task = prepare('SELECT * FROM tasks WHERE id=? AND project_id=?').get(req.params.taskId, req.params.projectId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (!canModify(req, task)) return res.status(403).json({ error: 'Access denied' });
  const map = { title:'title', description:'description', status:'status', priority:'priority', assigneeId:'assignee_id', deadline:'deadline', tags:'tags' };
  const updates = [], vals = [];
  Object.entries(map).forEach(([bk,col]) => {
    if (req.body[bk] !== undefined) { updates.push(`${col}=?`); vals.push(col==='tags' ? JSON.stringify(req.body[bk]) : (req.body[bk]||null)); }
  });
  if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });
  updates.push("updated_at=datetime('now')"); vals.push(req.params.taskId);
  prepare(`UPDATE tasks SET ${updates.join(',')} WHERE id=?`).run(...vals);
  const action = req.body.status && req.body.status!==task.status ? 'task_status_changed' : 'task_updated';
  log(req.user.id, req.params.projectId, req.params.taskId, action, { title: task.title, from: task.status, to: req.body.status });
  res.json({ task: prepare(`${taskSel} WHERE t.id=?`).get(req.params.taskId) });
});

router.delete('/:taskId', authenticate, requireProjectAccess, (req, res) => {
  const task = prepare('SELECT * FROM tasks WHERE id=? AND project_id=?').get(req.params.taskId, req.params.projectId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (!canModify(req, task)) return res.status(403).json({ error: 'Access denied' });
  prepare('DELETE FROM tasks WHERE id=?').run(req.params.taskId);
  log(req.user.id, req.params.projectId, null, 'task_deleted', { title: task.title });
  res.json({ message: 'Deleted' });
});

router.post('/:taskId/comments', authenticate, requireProjectAccess, (req, res) => {
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Content required' });
  if (!prepare('SELECT id FROM tasks WHERE id=? AND project_id=?').get(req.params.taskId, req.params.projectId)) return res.status(404).json({ error: 'Task not found' });
  const id = uuidv4();
  prepare('INSERT INTO comments (id,task_id,user_id,content) VALUES (?,?,?,?)').run(id, req.params.taskId, req.user.id, content.trim());
  log(req.user.id, req.params.projectId, req.params.taskId, 'comment_added');
  res.status(201).json({ comment: prepare(`SELECT c.*,u.name as user_name,u.avatar as user_avatar FROM comments c JOIN users u ON c.user_id=u.id WHERE c.id=?`).get(id) });
});

router.delete('/:taskId/comments/:commentId', authenticate, requireProjectAccess, (req, res) => {
  const comment = prepare('SELECT * FROM comments WHERE id=?').get(req.params.commentId);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });
  if (comment.user_id!==req.user.id && req.user.role!=='admin') return res.status(403).json({ error: 'Access denied' });
  prepare('DELETE FROM comments WHERE id=?').run(req.params.commentId);
  res.json({ message: 'Deleted' });
});

module.exports = router;
