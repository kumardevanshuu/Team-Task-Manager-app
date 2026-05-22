TEAM TASK MANAGER APP

A full-stack team task management application with role-based access control, kanban boards, and activity tracking.

Live Demo: https://team-task-manager-app-production-4821.up.railway.app

---

TECH STACK

Frontend     React 18, React Router v6, Vite
Backend      Node.js, Express.js
Database     SQLite (sql.js)
Auth         JWT + bcryptjs
Deployment   Railway

---

FEATURES

Authentication       JWT signup/login, bcrypt hashing, 7-day sessions
Role-Based Access    Admin / Project Manager / Member with enforced permissions
Projects             Create, edit, archive with color, deadline, progress tracking
Team Management      Invite members, assign project roles, remove members
Task Management      Title, description, priority, assignee, deadline
Kanban Board         Visual To Do / In Progress / Review / Done columns
List View            Tabular view with filters by status, priority, assignee
Dashboard            Personal stats, overdue tasks, activity feed
Comments             Threaded per-task comments
Activity Log         Automatic audit trail for all project actions
Admin Panel          User role management and deletion
Profile              Update name, change password

---

Getting Started

Windows:
  cd taskflow
  npm install
  npm run build
  set NODE_ENV=production && npm start

---

ENVIRONMENTAL VARIABLES

PORT         8080
JWT_SECRET   your-secret-key
NODE_ENV     production

---

PERMISSIONS

Action                  Admin     Manager     Member
Create project          Yes       Yes         Yes
Edit/delete project     Yes       Own only    No
Add/remove members      Yes       Yes         No
Create tasks            Yes       Yes         Yes
Edit tasks              Yes       Yes         Own only
Manage users            Yes       No          No

---

API REFERENCES

AUTH
  POST    /api/auth/signup              Register (first user becomes admin)
  POST    /api/auth/login               Login
  GET     /api/auth/me                  Current user
  PATCH   /api/auth/profile             Update name or password
  GET     /api/dashboard                Dashboard data

PROJECTS
  GET     /api/projects                 List my projects
  POST    /api/projects                 Create project
  GET     /api/projects/:id             Project detail and activity
  PATCH   /api/projects/:id             Update project
  DELETE  /api/projects/:id             Delete project
  POST    /api/projects/:id/members     Add member
  PATCH   /api/projects/:id/members/:uid    Change member role
  DELETE  /api/projects/:id/members/:uid    Remove member

TASKS
  GET     /api/projects/:pid/tasks              List tasks
  POST    /api/projects/:pid/tasks              Create task
  GET     /api/projects/:pid/tasks/:id          Task detail with comments
  PATCH   /api/projects/:pid/tasks/:id          Update task
  DELETE  /api/projects/:pid/tasks/:id          Delete task
  POST    /api/projects/:pid/tasks/:id/comments         Add comment
  DELETE  /api/projects/:pid/tasks/:id/comments/:cid    Delete comment

USERS (Admin only)
  GET     /api/users                    List all users
  PATCH   /api/users/:id/role           Change role
  DELETE  /api/users/:id                Delete user

---

PROJECT STRUCTURE

team task manager/
  server/
    index.js
    db/database.js
    middleware/auth.js
    routes/
      auth.js
      users.js
      projects.js
      tasks.js
  client/
    src/
      pages/
      components/
      context/
      utils/api.js
      main.jsx
      index.css
    index.html
    vite.config.js
  railway.toml
  package.json

---

License

MIT
