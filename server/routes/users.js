const express = require('express');
const { prepare } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/', authenticate, (req, res) => {
  res.json({ users: prepare('SELECT id,name,email,role,avatar,created_at FROM users ORDER BY name').all() });
});

router.patch('/:id/role', authenticate, requireAdmin, (req, res) => {
  const { role } = req.body;
  if (!['admin','member'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot change your own role' });
  if (!prepare('SELECT id FROM users WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'User not found' });
  prepare("UPDATE users SET role=?,updated_at=datetime('now') WHERE id=?").run(role, req.params.id);
  res.json({ message: 'Role updated' });
});

router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  if (!prepare('SELECT id FROM users WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'User not found' });
  prepare('DELETE FROM users WHERE id=?').run(req.params.id);
  res.json({ message: 'User deleted' });
});

module.exports = router;
