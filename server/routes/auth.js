const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { prepare } = require('../db/database');
const { authenticate, generateToken } = require('../middleware/auth');
const router = express.Router();

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email || !password) return res.status(400).json({ error: 'All fields required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be 6+ characters' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Invalid email' });
    if (prepare('SELECT id FROM users WHERE email=?').get(email.toLowerCase())) return res.status(409).json({ error: 'Email already registered' });

    const count = prepare('SELECT COUNT(*) as c FROM users').get().c;
    const role = count === 0 ? 'admin' : 'member';
    const colors = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981','#3b82f6','#ef4444','#14b8a6'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const initials = name.trim().split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2);
    const id = uuidv4();

    prepare('INSERT INTO users (id,name,email,password,role,avatar) VALUES (?,?,?,?,?,?)').run(
      id, name.trim(), email.toLowerCase(), await bcrypt.hash(password, 12), role, JSON.stringify({ color, initials })
    );
    const user = prepare('SELECT id,name,email,role,avatar FROM users WHERE id=?').get(id);
    res.status(201).json({ user, token: generateToken(user) });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = prepare('SELECT * FROM users WHERE email=?').get(email.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: 'Invalid credentials' });
    const { password: _, ...safe } = user;
    res.json({ user: safe, token: generateToken(safe) });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));

router.patch('/profile', authenticate, async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const updates = [], vals = [];
    if (name?.trim()) { updates.push('name=?'); vals.push(name.trim()); }
    if (newPassword) {
      if (!currentPassword) return res.status(400).json({ error: 'Current password required' });
      const u = prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
      if (!(await bcrypt.compare(currentPassword, u.password))) return res.status(401).json({ error: 'Wrong current password' });
      if (newPassword.length < 6) return res.status(400).json({ error: 'New password must be 6+ chars' });
      updates.push('password=?'); vals.push(await bcrypt.hash(newPassword, 12));
    }
    if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });
    updates.push("updated_at=datetime('now')"); vals.push(req.user.id);
    prepare(`UPDATE users SET ${updates.join(',')} WHERE id=?`).run(...vals);
    res.json({ user: prepare('SELECT id,name,email,role,avatar FROM users WHERE id=?').get(req.user.id) });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

module.exports = router;
