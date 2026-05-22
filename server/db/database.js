const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/taskflow.db');
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let _db = null;
let _dirty = false;

// Persist to disk every 3 seconds when there are changes
const persist = () => {
  if (!_db || !_dirty) return;
  try {
    fs.writeFileSync(DB_PATH, Buffer.from(_db.export()));
    _dirty = false;
  } catch (e) { console.error('DB persist error:', e.message); }
};

setInterval(persist, 3000);
['exit', 'SIGINT', 'SIGTERM'].forEach(sig => process.on(sig, () => { persist(); process.exit(0); }));

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member',
    avatar TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT,
    status TEXT NOT NULL DEFAULT 'active', color TEXT DEFAULT '#6366f1',
    owner_id TEXT NOT NULL, deadline TEXT,
    created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS project_members (
    project_id TEXT NOT NULL, user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member', joined_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (project_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT,
    status TEXT NOT NULL DEFAULT 'todo', priority TEXT NOT NULL DEFAULT 'medium',
    project_id TEXT NOT NULL, assignee_id TEXT, reporter_id TEXT NOT NULL,
    deadline TEXT, tags TEXT DEFAULT '[]', position INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY, task_id TEXT NOT NULL, user_id TEXT NOT NULL,
    content TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS activity_log (
    id TEXT PRIMARY KEY, user_id TEXT, project_id TEXT, task_id TEXT,
    action TEXT NOT NULL, meta TEXT DEFAULT '{}', created_at TEXT DEFAULT (datetime('now'))
  );
`;

// Query helper — returns array of row objects
const query = (sql, params = []) => {
  try {
    const stmt = _db.prepare(sql);
    if (params.length) stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  } catch (e) {
    console.error('Query error:', sql.slice(0, 80), e.message);
    throw e;
  }
};

// Execute helper — for INSERT/UPDATE/DELETE
const run = (sql, params = []) => {
  try {
    _db.run(sql, params);
    _dirty = true;
  } catch (e) {
    console.error('Run error:', sql.slice(0, 80), e.message);
    throw e;
  }
};

// Mimic better-sqlite3's prepare().get() / .all() / .run() interface
const prepare = (sql) => ({
  get: (...args) => query(sql, args.flat())[0] || null,
  all: (...args) => query(sql, args.flat()),
  run: (...args) => { run(sql, args.flat()); return { changes: 1 }; }
});

// Initialize — MUST be called before anything else
const initialize = async () => {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    _db = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    _db = new SQL.Database();
  }
  _db.run(SCHEMA);
  _dirty = true;
  persist();
  console.log('✅ Database ready');
};

module.exports = { prepare, initialize };
