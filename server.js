// ShopBase E-Commerce & Payment Platform (demo backend)
// Full stack: MongoDB + Express + React + Node + Redis + Stripe.
// This runnable version uses in-memory data; production persists to
// MongoDB, caches catalogue/cart in Redis, and charges via Stripe.
// Run: npm install express jsonwebtoken && JWT_SECRET=change-me node server.js
// Secrets come from environment variables only - never commit them.
const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const app = express();
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
const users = [];      // {id, name, email, passwordHash, role}
const products = [];   // {id, name, price, stock}
const carts = new Map();   // userId -> [{productId, qty}] (Redis in production)
const orders = [];     // {id, userId, items, total, status}
let nextId = 1;

const hash = (pw) => crypto.createHash('sha256').update(pw).digest('hex');

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'invalid or missing token' });
  }
}

function requireRole(role) {
  return (req, res, next) =>
    req.user.role === role ? next() : res.status(403).json({ error: 'forbidden: ' + role + ' only' });
}

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role } = req.body;
  if (users.some((u) => u.email === email)) return res.status(409).json({ error: 'email already registered' });
  const user = { id: nextId++, name, email, passwordHash: hash(password), role: role === 'admin' ? 'admin' : 'customer' };
  users.push(user);
  res.status(201).json({ id: user.id, name, email, role: user.role });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email && u.passwordHash === hash(password));
  if (!user) return res.status(401).json({ error: 'invalid credentials' });
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, role: user.role });
});

app.get('/api/products', (req, res) => res.json(products));

app.post('/api/products', auth, requireRole('admin'), (req, res) => {
  const product = { id: nextId++, name: req.body.name, price: req.body.price, stock: req.body.stock || 0 };
  products.push(product);
  res.status(201).json(product);
});

app.get('/api/cart', auth, (req, res) => res.json(carts.get(req.user.id) || []));

app.post('/api/cart', auth, (req, res) => {
  const cart = carts.get(req.user.id) || [];
  cart.push({ productId: req.body.productId, qty: req.body.qty || 1 });
  carts.set(req.user.id, cart);
  res.status(201).json(cart);
});

app.post('/api/checkout', auth, (req, res) => {
  const cart = carts.get(req.user.id) || [];
  if (!cart.length) return res.status(400).json({ error: 'cart is empty' });
  let total = 0;
  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return res.status(404).json({ error: 'product not found: ' + item.productId });
    total += product.price * item.qty;
  }
  const order = { id: nextId++, userId: req.user.id, items: cart, total, status: 'pending_payment' };
  orders.push(order);
  carts.set(req.user.id, []);
  // Production: create a Stripe Checkout Session / PaymentIntent here and
  // return its client secret / URL. Amount is in the smallest currency unit.
  res.status(201).json({ order, payment: { provider: 'stripe', amount: Math.round(total * 100), status: 'requires_payment' } });
});

// Stripe webhook: verify signature with STRIPE_WEBHOOK_SECRET in production
// (stripe.webhooks.constructEvent) before trusting the payload.
app.post('/api/webhooks/stripe', (req, res) => {
  const event = req.body;
  if (event.type === 'checkout.session.completed' || event.type === 'payment_intent.succeeded') {
    const orderId = event.data && event.data.object && event.data.object.metadata && event.data.object.metadata.orderId;
    const order = orders.find((o) => o.id === Number(orderId));
    if (order) order.status = 'paid';
  }
  res.json({ received: true });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('ShopBase API listening on port ' + PORT));
