// CodeAlpha Full Stack - Task 2: Social Media Platform
// Student: ABIN KUMAR M | Student ID: CA/DF1/461246
// Stack: Node.js + Express backend, JSON file as database, HTML/CSS/JS frontend.

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3002;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Simple JSON database ----------
function seedData() {
  return {
    users: [],     // { id, name, email, passwordHash, salt, bio, following: [] }
    sessions: {},  // token -> userId
    posts: []      // { id, userId, content, likes: [userId], comments: [{id,userId,text,createdAt}], createdAt }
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
function publicUser(u) {
  return {
    id: u.id, name: u.name, email: u.email, bio: u.bio || '',
    following: u.following || [],
    followersCount: db.users.filter(x => (x.following || []).includes(u.id)).length
  };
}
function postWithDetails(post, currentUserId) {
  const author = db.users.find(u => u.id === post.userId);
  return {
    id: post.id, content: post.content, createdAt: post.createdAt,
    author: author ? { id: author.id, name: author.name } : { id: 0, name: 'Unknown' },
    likesCount: post.likes.length,
    likedByMe: post.likes.includes(currentUserId),
    comments: post.comments.map(c => {
      const cu = db.users.find(u => u.id === c.userId);
      return { id: c.id, text: c.text, createdAt: c.createdAt, author: cu ? cu.name : 'Unknown' };
    })
  };
}

// ---------- Auth APIs ----------
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
  if (db.users.some(u => u.email === email.toLowerCase()))
    return res.status(400).json({ error: 'Email already registered. Please login.' });
  const salt = crypto.randomBytes(16).toString('hex');
  const user = { id: Date.now(), name, email: email.toLowerCase(), bio: '', following: [], salt, passwordHash: hashPassword(password, salt) };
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

// ---------- Profile APIs ----------
app.get('/api/me', auth, (req, res) => res.json(publicUser(req.user)));

app.put('/api/me', auth, (req, res) => {
  const { name, bio } = req.body || {};
  if (name) req.user.name = name;
  if (bio !== undefined) req.user.bio = bio;
  saveDb();
  res.json(publicUser(req.user));
});

app.get('/api/users', auth, (req, res) => {
  // List other users so we can follow them
  res.json(db.users.filter(u => u.id !== req.user.id).map(publicUser));
});

app.post('/api/users/:id/follow', auth, (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user.id) return res.status(400).json({ error: 'You cannot follow yourself' });
  if (!db.users.some(u => u.id === targetId)) return res.status(404).json({ error: 'User not found' });
  if (!req.user.following) req.user.following = [];
  const idx = req.user.following.indexOf(targetId);
  if (idx >= 0) req.user.following.splice(idx, 1); // unfollow
  else req.user.following.push(targetId);          // follow
  saveDb();
  res.json(publicUser(req.user));
});

// ---------- Post APIs ----------
app.get('/api/posts', auth, (req, res) => {
  const feed = [...db.posts].reverse().map(p => postWithDetails(p, req.user.id));
  res.json(feed);
});

app.post('/api/posts', auth, (req, res) => {
  const { content } = req.body || {};
  if (!content || !content.trim()) return res.status(400).json({ error: 'Post content is required' });
  const post = { id: Date.now(), userId: req.user.id, content: content.trim(), likes: [], comments: [], createdAt: new Date().toISOString() };
  db.posts.push(post);
  saveDb();
  res.json(postWithDetails(post, req.user.id));
});

app.delete('/api/posts/:id', auth, (req, res) => {
  const post = db.posts.find(p => p.id === Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.userId !== req.user.id) return res.status(403).json({ error: 'You can delete only your own posts' });
  db.posts = db.posts.filter(p => p.id !== post.id);
  saveDb();
  res.json({ message: 'Post deleted' });
});

app.post('/api/posts/:id/like', auth, (req, res) => {
  const post = db.posts.find(p => p.id === Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const idx = post.likes.indexOf(req.user.id);
  if (idx >= 0) post.likes.splice(idx, 1); // unlike
  else post.likes.push(req.user.id);       // like
  saveDb();
  res.json(postWithDetails(post, req.user.id));
});

app.post('/api/posts/:id/comments', auth, (req, res) => {
  const { text } = req.body || {};
  if (!text || !text.trim()) return res.status(400).json({ error: 'Comment text is required' });
  const post = db.posts.find(p => p.id === Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });
  post.comments.push({ id: Date.now(), userId: req.user.id, text: text.trim(), createdAt: new Date().toISOString() });
  saveDb();
  res.json(postWithDetails(post, req.user.id));
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'task2-social-media' }));

app.listen(PORT, () => console.log(`Social media app running at http://localhost:${PORT}`));
