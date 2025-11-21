// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
// const cors = require('cors'); // not used; we set headers directly to avoid confusion

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');

const app = express();

app.use(express.json());
app.use(cookieParser());

// Build whitelist from env (comma separated)
const FRONTEND_ORIGINS = (process.env.FRONTEND_ORIGINS || process.env.FRONTEND_URL || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

console.log('Allowed origins:', FRONTEND_ORIGINS);

// Debug middleware to log incoming origin
app.use((req, res, next) => {
  console.log(`[CORS DEBUG] ${req.method} ${req.url} - Origin:`, req.headers.origin || '(no origin)');
  next();
});

// Explicit CORS middleware (must run before routes)
app.use((req, res, next) => {
  const origin = req.headers.origin;

  // allow non-browser clients (curl, server-to-server) which have no origin header
  if (!origin) {
    if (req.method === 'OPTIONS') return res.status(204).end();
    return next();
  }

  if (FRONTEND_ORIGINS.includes(origin)) {
    // echo the exact origin — required when using cookies (credentials)
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  } else {
    console.warn(`[CORS BLOCK] origin not allowed: ${origin}`);
    // Do not set allow headers for disallowed origins
  }

  // handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

// Serve static avatars/uploads if you have them
// const path = require('path');
// app.use('/avatars', express.static(path.join(__dirname, 'public/avatars')));

app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);

app.get('/', (req, res) => res.send('Backend running'));

mongoose.set('strictQuery', false);
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/merope_db';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on ${PORT}`));
  })
  .catch(err => {
    console.error('DB connection error', err);
    process.exit(1);
  });
