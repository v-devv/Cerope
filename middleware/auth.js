// backend/middleware/auth.js
require('dotenv').config();
const jwt = require('jsonwebtoken');

const requireAuth = (req, res, next) => {
  try {
    // try cookie first
    const token = req.cookies?.token || (req.headers.authorization && req.headers.authorization.split(' ')[1]);
    if (!token) return res.status(401).json({ message: 'Unauthorized: no token' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Unauthorized: invalid token' });
  }
};

module.exports = { requireAuth };
