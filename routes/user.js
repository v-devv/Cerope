// backend/routes/user.js
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

/**
 * Multer setup for avatar uploads
 */
const uploadDir = path.join(__dirname, '..', 'uploads', 'avatars');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const fname = `avatar-${req.userId || 'anon'}-${Date.now()}${ext}`;
    cb(null, fname);
  }
});
const fileFilter = (req, file, cb) => {
  if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image files allowed'), false);
  cb(null, true);
};
const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 }, fileFilter }); // 2MB

// GET /api/user/me - get profile (protected)
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password -__v');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error('Get profile error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/user/me - update profile (protected)
// Body: allowed fields only
// PUT /api/user/me - update profile (protected)
// Body: allowed fields only
router.put('/me', requireAuth, async (req, res) => {
  try {
    const allowed = [
      'firstName','lastName','dob','phone','country','city',
      'stylePreference','preferences','bio','avatarId','avatar'
    ];

    const updates = {};

    // only take allowed fields
    allowed.forEach(key => {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    });

    // Convert DOB to Date object
    if (updates.dob) {
      const d = new Date(updates.dob);
      if (!isNaN(d)) updates.dob = d;
      else delete updates.dob;
    }

    // Validate stylePreference
    if (
      updates.stylePreference &&
      !['Men', 'Women', 'Both', 'None'].includes(updates.stylePreference)
    ) {
      return res.status(400).json({ message: 'Invalid stylePreference value' });
    }

    // ⭐ IMPORTANT:
    // If user selected a PRESET avatarId → clear backend uploaded avatar
    if (updates.avatarId) {
      updates.avatar = '';     // remove uploaded avatar path
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      updates,
      { new: true }
    ).select('-password -__v');

    res.json({ message: 'Profile updated', user });

  } catch (err) {
    console.error('Update profile error', err);
    res.status(500).json({ message: 'Server error' });
  }
});



// POST /api/user/avatar - upload avatar image (protected)
// form-data: field name "avatar"
router.post('/avatar', requireAuth, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const publicPath = `/uploads/avatars/${req.file.filename}`;

    // Save to user doc, and optionally delete previous local avatar file
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Delete previous local avatar if it lives in uploads/avatars
    if (user.avatar && typeof user.avatar === 'string' && user.avatar.startsWith('/uploads/avatars/')) {
      const prev = path.join(__dirname, '..', user.avatar);
      fs.unlink(prev, (err) => { /* ignore errors */ });
    }

    user.avatar = publicPath;
    // clear avatarId when an uploaded image is used
    user.avatarId = '';
    await user.save();

    res.json({ message: 'Avatar uploaded', avatar: publicPath });
  } catch (err) {
    console.error('Avatar upload error', err);
    res.status(500).json({ message: 'Upload failed' });
  }
});

module.exports = router;
