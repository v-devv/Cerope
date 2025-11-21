require('dotenv').config(); // load .env once
const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');

const app = express();

// Basic middleware
app.use(express.json());
app.use(cookieParser());

// Build whitelist from env (comma separated)
const FRONTEND_ORIGINS = (process.env.FRONTEND_ORIGINS || process.env.FRONTEND_URL || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean); // e.g. ['https://cerope-fd.vercel.app', 'http://localhost:5173']

// CORS - dynamic origin (echo) for trusted origins + allow credentials
app.use(cors({
  origin: (origin, callback) => {
    // allow non-browser clients (curl, mobile apps) which have no origin
    if (!origin) return callback(null, true);

    // If the incoming origin is in our whitelist, allow it
    if (FRONTEND_ORIGINS.includes(origin)) {
      return callback(null, true);
    }

    // Otherwise block
    return callback(new Error(`CORS policy: origin ${origin} not allowed`), false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
}));

// Make sure preflight OPTIONS are handled
app.options('*', cors());

// Serve uploads (avatars) statically if you have an uploads or avatars folder
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// app.use('/avatars', express.static(path.join(__dirname, 'public/avatars')));

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);

// Simple root
app.get('/', (req, res) => res.send('Backend is running'));

// Mongoose config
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
