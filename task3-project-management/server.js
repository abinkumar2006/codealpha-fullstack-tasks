// CodeAlpha Full Stack - Task 3: Project Management Tool
// Student: ABIN KUMAR M | Student ID: CA/DF1/461246
// Stack: Node.js + Express backend, JSON file as database, HTML/CSS/JS frontend.

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3003;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Simple JSON database ----------
function seedData() {
  return {
    users: [],     // { id, name, email, passwordHash, salt }
    sessions: {},  // token -> userId
    projects: [],  // { id, ownerId, name, description, createdAt }
    tasks: []      // { id, projectId, ownerId, title, description, status, priority, assignee, dueDate, createdAt }
  };
}
function loadDb() {
  if (!fs.existsSync(DB_FILE)) {
    const data = seedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    return data;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}
let db = loadDb();
function saveDb() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }

// ---------- Password hashing (built-in crypto) ----------
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

// ---------- Auth helpers ----------
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const userId = db.sessions[token];
  if (!userId) return res.status(401).json({ error: 'Please login first' });
  req.user = db.users.find(u => u.id === userId);
  if (!req.user) return res.status(401).json({ error: 'User not found' });
  next();
}
function publicUser(u) { return { id: u.id, name: u.name, email: u.email }; }
function ownProject(req, res) {
  const project = db.projects.find(p => p.id === Number(req.params.id) && p.ownerId === req.user.id);
  if (!project) { res.status(404).json({ error: 'Project not found' }); return null; }
  return project;
}

// ---------- Auth APIs ----------
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
  if (db.users.some(u => u.email === email.toLowerCase()))
    return res.status(400).json({ error: 'Email already registered. Please login.' });
  const salt = crypto.randomBytes(16).toString('hex');
  const user = { id: Date.now(), name, email: email.toLowerCase(), salt, passwordHash: hashPassword(password, salt) };
  db.users.push(user);
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.id;
  saveDb();
  res.json({ token, user: publicUser(user) });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.users.find(u => u.email === (email || '').toLowerCase());
  if (!user || hashPassword(password || '', user.salt) !== user.passwordHash)
    return res.status(401).json({ error: 'Invalid email or password' });
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.id;
  saveDb();
  res.json({ token, user: publicUser(user) });
});

// ---------- Project APIs ----------
app.get('/api/projects', auth, (req, res) => {
  const mine = db.projects.filter(p => p.ownerId === req.user.id).map(p => ({
    ...p,
    taskCount: db.tasks.filter(t => t.projectId === p.id).length,
    doneCount: db.tasks.filter(t => t.projectId === p.id && t.status === 'Done').length
  }));
  res.json(mine.reverse());
});

app.post('/api/projects', auth, (req, res) => {
  const { name, description } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Project name is required' });
  const project = { id: Date.now(), ownerId: req.user.id, name: name.trim(), description: description || '', createdAt: new Date().toISOString() };
  db.projects.push(project);
  saveDb();
  res.json(project);
});

app.put('/api/projects/:id', auth, (req, res) => {
  const project = ownProject(req, res);
  if (!project) return;
  const { name, description } = req.body || {};
  if (name) project.name = name;
  if (description !== undefined) project.description = description;
  saveDb();
  res.json(project);
});

app.delete('/api/projects/:id', auth, (req, res) => {
  const project = ownProject(req, res);
  if (!project) return;
  db.projects = db.projects.filter(p => p.id !== project.id);
  db.tasks = db.tasks.filter(t => t.projectId !== project.id);
  saveDb();
  res.json({ message: 'Project and its tasks deleted' });
});

// ---------- Task APIs ----------
app.get('/api/projects/:id/tasks', auth, (req, res) => {
  const project = ownProject(req, res);
  if (!project) return;
  res.json(db.tasks.filter(t => t.projectId === project.id));
});

app.post('/api/projects/:id/tasks', auth, (req, res) => {
  const project = ownProject(req, res);
  if (!project) return;
  const { title, description, priority, assignee, dueDate } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ error: 'Task title is required' });
  const task = {
    id: Date.now(), projectId: project.id, ownerId: req.user.id,
    title: title.trim(), description: description || '',
    status: 'To Do', // To Do -> In Progress -> Done
    priority: priority || 'Medium', assignee: assignee || '', dueDate: dueDate || '',
    createdAt: new Date().toISOString()
  };
  db.tasks.push(task);
  saveDb();
  res.json(task);
});

app.put('/api/tasks/:id', auth, (req, res) => {
  const task = db.tasks.find(t => t.id === Number(req.params.id) && t.ownerId === req.user.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { title, description, status, priority, assignee, dueDate } = req.body || {};
  if (title) task.title = title;
  if (description !== undefined) task.description = description;
  if (status && ['To Do', 'In Progress', 'Done'].includes(status)) task.status = status;
  if (priority) task.priority = priority;
  if (assignee !== undefined) task.assignee = assignee;
  if (dueDate !== undefined) task.dueDate = dueDate;
  saveDb();
  res.json(task);
});

app.delete('/api/tasks/:id', auth, (req, res) => {
  const task = db.tasks.find(t => t.id === Number(req.params.id) && t.ownerId === req.user.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  db.tasks = db.tasks.filter(t => t.id !== task.id);
  saveDb();
  res.json({ message: 'Task deleted' });
});

// ---------- Dashboard summary ----------
app.get('/api/stats', auth, (req, res) => {
  const myTasks = db.tasks.filter(t => t.ownerId === req.user.id);
  res.json({
    projects: db.projects.filter(p => p.ownerId === req.user.id).length,
    totalTasks: myTasks.length,
    todo: myTasks.filter(t => t.status === 'To Do').length,
    inProgress: myTasks.filter(t => t.status === 'In Progress').length,
    done: myTasks.filter(t => t.status === 'Done').length
  });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'task3-project-management' }));

app.listen(PORT, () => console.log(`Project management tool running at http://localhost:${PORT}`));
