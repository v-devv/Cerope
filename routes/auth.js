// backend/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';
const isProd = process.env.NODE_ENV === 'production';

// Helper: create cookie with token
function sendTokenAsCookie(res, userId) {
  const token = jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

  res.cookie('token', token, {
    httpOnly: true,
    secure: isProd,                                // true in production (HTTPS)
    sameSite: isProd ? 'none' : 'lax',             // none in prod for cross-site cookies
    path: '/',                                     // ensure cookie available on all routes
    maxAge: 1000 * 60 * 60 * 24 * 7                // 7 days
  });

  return token;
}

function buildSafeUser(userDoc) {
  if (!userDoc) return null;
  return {
    id: userDoc._id,
    firstName: userDoc.firstName || userDoc.name || '',
    lastName: userDoc.lastName || '',
    email: userDoc.email,
    avatar: userDoc.avatar || null,
    avatarId: userDoc.avatarId || null
  };
}

// POST /api/auth/register
// body: { name, email, password }
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already in use' });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    // split name into first/last if possible
    const nameParts = String(name).trim().split(/\s+/);
    const firstName = nameParts.shift() || '';
    const lastName = nameParts.join(' ') || '';

    const user = await User.create({
      firstName,
      lastName,
      name,         // keep raw name if you use it
      email,
      password: hashed
    });

    // set token cookie
    sendTokenAsCookie(res, user._id);

    const safe = buildSafeUser(user);
    res.status(201).json({ message: 'User registered', user: safe });
  } catch (err) {
    console.error('Register error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/login
// body: { email, password }
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Missing email or password' });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Invalid credentials' });

    sendTokenAsCookie(res, user._id);

    const safe = buildSafeUser(user);
    res.json({ message: 'Logged in', user: safe });
  } catch (err) {
    console.error('Login error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  try {
    // Clear cookie with same options used to set it (path/sameSite/secure)
    res.clearCookie('token', {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      path: '/'
    });
    res.json({ message: 'Logged out' });
  } catch (err) {
    console.error('Logout error', err);
    res.status(500).json({ message: 'Logout failed' });
  }
});

module.exports = router;
