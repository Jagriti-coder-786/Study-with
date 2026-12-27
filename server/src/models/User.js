import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-z0-9_]+$/,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    avatar: {
      type: String,
      default: '',
      trim: true,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 300,
      trim: true,
    },
    studyInterests: {
      type: [String],
      default: [],
      validate: [(arr) => arr.length <= 10, 'Maximum 10 study interests allowed'],
    },
    education: {
      institution: { type: String, default: '', trim: true, maxlength: 120 },
      major: { type: String, default: '', trim: true, maxlength: 120 },
      graduationYear: { type: Number, min: 1950, max: 2100 },
    },
    preferences: {
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
      accentPreset: { type: String, enum: ['sage', 'midnight', 'beige', 'custom'], default: 'sage' },
      customAccentColor: { type: String, default: '#538262' },
      emailNotifications: { type: Boolean, default: true },
      leaderboardOptIn: { type: Boolean, default: true },
    },
    xp: {
      type: Number,
      default: 0,
      min: 0,
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
    },
    profileVisibility: {
      type: String,
      enum: ['public', 'friends', 'private'],
      default: 'public',
    },
    role: {
      type: String,
      enum: ['student', 'moderator', 'admin'],
      default: 'student',
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'deleted'],
      default: 'active',
    },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });

export const User = mongoose.model('User', userSchema);
