const jwt = require('jsonwebtoken');
const { prepare } = require('../db/database');
const JWT_SECRET = process.env.JWT_SECRET || 'taskflow-change-this-in-production';

const authenticate = (req, res, next) => {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(h.split(' ')[1], JWT_SECRET);
    const user = prepare('SELECT id,name,email,role,avatar FROM users WHERE id=?').get(decoded.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch { return res.status(401).json({ error: 'Invalid or expired token' }); }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
};

const requireProjectAccess = (req, res, next) => {
  const pid = req.params.projectId || req.params.id;
  const project = prepare('SELECT * FROM projects WHERE id=?').get(pid);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (req.user.role === 'admin') { req.project = project; return next(); }
  const membership = prepare('SELECT * FROM project_members WHERE project_id=? AND user_id=?').get(pid, req.user.id);
  if (!membership) return res.status(403).json({ error: 'Access denied' });
  req.project = project; req.membership = membership; next();
};

const requireProjectManager = (req, res, next) => {
  if (req.user.role === 'admin') return next();
  if (req.membership?.role !== 'manager') return res.status(403).json({ error: 'Manager access required' });
  next();
};

const generateToken = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

module.exports = { authenticate, requireAdmin, requireProjectAccess, requireProjectManager, generateToken };
