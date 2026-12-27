import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    nameNormalized: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    color: {
      type: String,
      default: '#538262',
      match: /^#[0-9A-Fa-f]{6}$/,
    },
    targetMinutes: {
      type: Number,
      min: 0,
      default: 0,
    },
    archived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

subjectSchema.index({ userId: 1, nameNormalized: 1 }, { unique: true });

export const Subject = mongoose.model('Subject', subjectSchema);
