import mongoose from 'mongoose';

const studyRoomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
      index: true,
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true,
    },
    passwordHash: {
      type: String,
      default: null,
      select: false,
    },
    maxParticipants: {
      type: Number,
      min: 2,
      max: 100,
      default: 20,
    },
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active',
      index: true,
    },
    roomGoal: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    settings: {
      defaultFocusMinutes: { type: Number, min: 5, max: 180, default: 25 },
      defaultBreakMinutes: { type: Number, min: 1, max: 60, default: 5 },
    },
  },
  { timestamps: true }
);

studyRoomSchema.index({ visibility: 1, status: 1, createdAt: -1 });

export const StudyRoom = mongoose.model('StudyRoom', studyRoomSchema);
