const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

async function start() {
  // Init DB first — everything depends on it
  const db = require('./db/database');
  await db.initialize();

  // Routes
  app.use('/api/auth',    require('./routes/auth'));
  app.use('/api/users',   require('./routes/users'));
  app.use('/api/projects', require('./routes/projects'));
  app.use('/api/projects/:projectId/tasks', require('./routes/tasks'));

  // Dashboard
  const { authenticate } = require('./middleware/auth');
  app.get('/api/dashboard', authenticate, (req, res) => {
    const uid = req.user.id;

    const myTasks = db.prepare(`
      SELECT t.*, p.name as project_name, p.color as project_color, u.name as assignee_name
      FROM tasks t JOIN projects p ON t.project_id=p.id LEFT JOIN users u ON t.assignee_id=u.id
      WHERE t.assignee_id=? OR t.reporter_id=?
      ORDER BY t.created_at DESC LIMIT 50
    `).all(uid, uid);

    const overdue = db.prepare(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t JOIN projects p ON t.project_id=p.id
      WHERE (t.assignee_id=? OR t.reporter_id=?) AND t.deadline<datetime('now') AND t.status!='done'
      ORDER BY t.deadline ASC
    `).all(uid, uid);

    const statsByStatus   = db.prepare(`SELECT status, COUNT(*) as count FROM tasks WHERE assignee_id=? GROUP BY status`).all(uid);
    const statsByPriority = db.prepare(`SELECT priority, COUNT(*) as count FROM tasks WHERE assignee_id=? AND status!='done' GROUP BY priority`).all(uid);

    const recentActivity = db.prepare(`
      SELECT al.*, u.name as user_name, p.name as project_name
      FROM activity_log al LEFT JOIN users u ON al.user_id=u.id LEFT JOIN projects p ON al.project_id=p.id
      WHERE al.project_id IN (SELECT project_id FROM project_members WHERE user_id=?)
      ORDER BY al.created_at DESC LIMIT 10
    `).all(uid);

    const myProjects = db.prepare(`
      SELECT p.*, pm.role as my_role,
        (SELECT COUNT(*) FROM tasks WHERE project_id=p.id) as task_count,
        (SELECT COUNT(*) FROM tasks WHERE project_id=p.id AND status='done') as done_count
      FROM projects p JOIN project_members pm ON pm.project_id=p.id AND pm.user_id=?
      ORDER BY p.updated_at DESC LIMIT 6
    `).all(uid);

    res.json({ myTasks, overdue, statsByStatus, statsByPriority, recentActivity, myProjects });
  });

  // Serve React in production
  if (process.env.NODE_ENV === 'production') {
    const dist = path.join(__dirname, '../client/dist');
    app.use(express.static(dist));
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.listen(PORT, () => console.log(`🚀 TaskFlow running → http://localhost:${PORT}`));
}

start().catch(err => { console.error('Startup failed:', err); process.exit(1); });
