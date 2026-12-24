// CodeAlpha Full Stack - Task 1: Simple E-commerce Store
// Student: ABIN KUMAR M | Student ID: CA/DF1/461246
// Stack: Node.js + Express backend, JSON file as database, HTML/CSS/JS frontend.

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3001;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Simple JSON database ----------
function seedData() {
  return {
    users: [],       // { id, name, email, passwordHash, salt }
    sessions: {},    // token -> userId
    products: [
      { id: 1, name: 'Wireless Headphones', category: 'Electronics', price: 1999, stock: 20, emoji: '🎧', description: 'Bluetooth headphones with 40-hour battery life.' },
      { id: 2, name: 'Smart Watch', category: 'Electronics', price: 2999, stock: 15, emoji: '⌚', description: 'Fitness tracking, heart-rate monitor and notifications.' },
      { id: 3, name: 'Running Shoes', category: 'Fashion', price: 2499, stock: 30, emoji: '👟', description: 'Lightweight breathable running shoes.' },
      { id: 4, name: 'Cotton T-Shirt', category: 'Fashion', price: 599, stock: 50, emoji: '👕', description: 'Comfortable 100% cotton t-shirt.' },
      { id: 5, name: 'JavaScript Book', category: 'Books', price: 799, stock: 25, emoji: '📘', description: 'Learn modern JavaScript from basics to advanced.' },
      { id: 6, name: 'Node.js Guide', category: 'Books', price: 899, stock: 18, emoji: '📗', description: 'Build backend APIs with Node.js and Express.' },
      { id: 7, name: 'Travel Backpack', category: 'Accessories', price: 1499, stock: 22, emoji: '🎒', description: 'Water-resistant backpack with laptop pocket.' },
      { id: 8, name: 'Sunglasses', category: 'Accessories', price: 999, stock: 35, emoji: '🕶️', description: 'UV-protection stylish sunglasses.' }
    ],
    carts: {},       // userId -> [{ productId, qty }]
    orders: []       // { id, userId, items, total, address, status, createdAt }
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

// ---------- Password hashing (built-in crypto, no extra package) ----------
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

// ---------- Product APIs ----------
app.get('/api/products', (req, res) => {
  let list = db.products;
  const { search, category } = req.query;
  if (category && category !== 'All') list = list.filter(p => p.category === category);
  if (search) list = list.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  res.json(list);
});

app.get('/api/products/:id', (req, res) => {
  const product = db.products.find(p => p.id === Number(req.params.id));
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// ---------- Cart APIs ----------
function cartWithDetails(userId) {
  const items = (db.carts[userId] || []).map(item => {
    const product = db.products.find(p => p.id === item.productId);
    return { ...item, name: product.name, price: product.price, emoji: product.emoji, subtotal: product.price * item.qty };
  });
  return { items, total: items.reduce((sum, i) => sum + i.subtotal, 0) };
}

app.get('/api/cart', auth, (req, res) => res.json(cartWithDetails(req.user.id)));

app.post('/api/cart', auth, (req, res) => {
  const { productId, qty = 1 } = req.body || {};
  const product = db.products.find(p => p.id === Number(productId));
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (!db.carts[req.user.id]) db.carts[req.user.id] = [];
  const existing = db.carts[req.user.id].find(i => i.productId === product.id);
  if (existing) existing.qty += qty;
  else db.carts[req.user.id].push({ productId: product.id, qty });
  saveDb();
  res.json(cartWithDetails(req.user.id));
});

app.delete('/api/cart/:productId', auth, (req, res) => {
  db.carts[req.user.id] = (db.carts[req.user.id] || []).filter(i => i.productId !== Number(req.params.productId));
  saveDb();
  res.json(cartWithDetails(req.user.id));
});

// ---------- Order APIs ----------
app.post('/api/orders', auth, (req, res) => {
  const { address } = req.body || {};
  const cart = cartWithDetails(req.user.id);
  if (cart.items.length === 0) return res.status(400).json({ error: 'Cart is empty' });
  if (!address) return res.status(400).json({ error: 'Delivery address is required' });
  // Reduce stock
  for (const item of cart.items) {
    const product = db.products.find(p => p.id === item.productId);
    if (product.stock < item.qty) return res.status(400).json({ error: `Only ${product.stock} left for ${product.name}` });
    product.stock -= item.qty;
  }
  const order = {
    id: 'ORD' + Date.now(), userId: req.user.id, items: cart.items,
    total: cart.total, address, status: 'Placed', createdAt: new Date().toISOString()
  };
  db.orders.push(order);
  db.carts[req.user.id] = [];
  saveDb();
  res.json(order);
});

app.get('/api/orders', auth, (req, res) => {
  res.json(db.orders.filter(o => o.userId === req.user.id).reverse());
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'task1-ecommerce' }));

app.listen(PORT, () => console.log(`E-commerce store running at http://localhost:${PORT}`));
