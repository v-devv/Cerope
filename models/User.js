// backend/models/User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // authentication
  name: { type: String, required: true },         // display name (used at registration)
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },

  // setup/profile fields
  firstName: { type: String, default: '' },
  lastName: { type: String, default: '' },
  avatar: { type: String, default: '' },          // path or URL to uploaded avatar (e.g. /uploads/avatars/...)
  avatarId: { type: String, default: '' },        // preset avatar key (like 'avatar-01') if chosen
  dob: { type: Date },
  phone: { type: String, default: '' },
  country: { type: String, default: '' },
  city: { type: String, default: '' },

  // style preference: Men, Women, Both, None
  stylePreference: { type: String, enum: ['Men', 'Women', 'Both', 'None'], default: 'None' },

  // free-form preferences object (sizes, colors, etc.)
  preferences: { type: mongoose.Schema.Types.Mixed, default: {} },

  bio: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
