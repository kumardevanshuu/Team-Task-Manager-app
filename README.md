# 🚀 TaskFlow — Team Task Manager

A full-stack team task management app with role-based access control, kanban boards, and activity tracking.

---

## ✨ Features

| Feature | Details |
|---------|---------|
| **Authentication** | JWT signup/login, bcrypt hashing, 7-day sessions |
| **Role-Based Access** | Admin / Project Manager / Member with enforced permissions |
| **Projects** | Create, edit, archive with color, deadline, progress tracking |
| **Team Management** | Invite members, assign project roles, remove members |
| **Task Management** | Title, description, priority, assignee, deadline, tags |
| **Kanban Board** | Visual To Do / In Progress / Review / Done columns |
| **List View** | Tabular view with multi-filter (status, priority, assignee) |
| **Dashboard** | Personal stats, overdue tasks, activity feed, project progress |
| **Comments** | Threaded per-task comments |
| **Activity Log** | Automatic audit trail for all project actions |
| **Admin Panel** | User role management and deletion |
| **Profile** | Update name, change password |

---

## 🏗️ Tech Stack

- **Frontend**: React 18, React Router v6, Vite, Lucide icons
- **Backend**: Node.js, Express.js
- **Database**: SQLite (better-sqlite3 — zero config, file-based)
- **Auth**: JWT + bcryptjs
- **Deployment**: Railway

---

## 🚀 Quick Start (Local)

```bash
# 1. Install server dependencies
npm install

# 2. Build the frontend
npm run build

# 3. Start in production mode (serves frontend + API on port 3001)
NODE_ENV=production npm start
```

Visit: http://localhost:3001

### Development mode (hot reload)

```bash
# Terminal 1 - Backend
npm install
node server/index.js

# Terminal 2 - Frontend dev server (port 5173, proxies /api to 3001)
cd client
npm install
npm run dev
```

### Environment Variables

Create `.env` in the root (optional — defaults work out of the box):

```env
PORT=3001
JWT_SECRET=change-this-to-a-long-random-string
DB_PATH=./data/taskflow.db
NODE_ENV=production
```

---

## 🌐 Deploy to Railway

1. Push this repo to GitHub
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
3. Select your repository
4. Set environment variables in Railway dashboard:
   - `JWT_SECRET` → any long random string
   - `NODE_ENV` → `production`
5. Railway reads `railway.toml` and auto-deploys

**Build process Railway runs:**
```
npm run build   # installs client deps + builds React to client/dist/
npm start       # Express serves API + static files on $PORT
```

---

## 📋 API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | No | Register (first user → admin) |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Current user |
| PATCH | `/api/auth/profile` | Yes | Update name / password |
| GET | `/api/dashboard` | Yes | Dashboard data |

### Projects
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/projects` | Any | My projects |
| POST | `/api/projects` | Any | Create project |
| GET | `/api/projects/:id` | Member | Project detail + activity |
| PATCH | `/api/projects/:id` | Manager | Update project |
| DELETE | `/api/projects/:id` | Manager | Delete project |
| POST | `/api/projects/:id/members` | Manager | Add member |
| PATCH | `/api/projects/:id/members/:uid` | Manager | Change member role |
| DELETE | `/api/projects/:id/members/:uid` | Manager | Remove member |

### Tasks
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/projects/:pid/tasks` | Member | List tasks (filterable) |
| POST | `/api/projects/:pid/tasks` | Member | Create task |
| GET | `/api/projects/:pid/tasks/:id` | Member | Task + comments |
| PATCH | `/api/projects/:pid/tasks/:id` | Reporter/Assignee/Mgr | Update task |
| DELETE | `/api/projects/:pid/tasks/:id` | Reporter/Assignee/Mgr | Delete task |
| POST | `/api/projects/:pid/tasks/:id/comments` | Member | Add comment |
| DELETE | `/api/projects/:pid/tasks/:id/comments/:cid` | Author/Admin | Delete comment |

### Users (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| PATCH | `/api/users/:id/role` | Change role |
| DELETE | `/api/users/:id` | Delete user |

---

## 🔐 Permissions Matrix

| Action | Admin | Proj Manager | Proj Member |
|--------|-------|--------------|-------------|
| Create project | ✅ | ✅ | ✅ |
| Edit/delete project | ✅ | Own only | ❌ |
| Add/remove members | ✅ | ✅ | ❌ |
| Create tasks | ✅ | ✅ | ✅ |
| Edit any task | ✅ | ✅ | Own tasks |
| Manage all users | ✅ | ❌ | ❌ |

---

## 📁 Project Structure

```
taskflow/
├── server/
│   ├── index.js              # Express entry point + dashboard route
│   ├── db/database.js        # SQLite schema + connection
│   ├── middleware/auth.js    # JWT + RBAC middleware
│   └── routes/
│       ├── auth.js           # Signup, login, profile
│       ├── users.js          # User management (admin)
│       ├── projects.js       # Project CRUD + members
│       └── tasks.js          # Task CRUD + comments
├── client/
│   ├── src/
│   │   ├── pages/            # Route components
│   │   ├── components/       # Shell, Avatar
│   │   ├── context/          # Auth context
│   │   ├── utils/api.js      # Axios client
│   │   ├── main.jsx          # Router
│   │   └── index.css         # Design system
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── railway.toml
├── package.json
└── README.md
```

---

## 🎬 Getting Started (Demo)

1. Sign up — **first user becomes Admin automatically**
2. Create a project from the Projects page
3. Sign up a second user (they become Member)
4. In your project → Members tab → Add them
5. Create tasks, assign them, drag through statuses on the Kanban board
6. Admin panel (`/users`) lets you promote members to Admin

---

## 📄 License

MIT
