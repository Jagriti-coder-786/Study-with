import mongoose from 'mongoose';

const roomSessionSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyRoom',
      required: true,
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sessionType: {
      type: String,
      enum: ['focus', 'break'],
      default: 'focus',
    },
    status: {
      type: String,
      enum: ['running', 'paused', 'completed'],
      default: 'running',
      index: true,
    },
    startedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    plannedDurationSeconds: {
      type: Number,
      required: true,
      min: 60,
      max: 10800,
      default: 1500,
    },
    pausedAt: {
      type: Date,
      default: null,
    },
    pausedDurationSeconds: {
      type: Number,
      min: 0,
      default: 0,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

roomSessionSchema.index({ roomId: 1, status: 1, startedAt: -1 });

export const RoomSession = mongoose.model('RoomSession', roomSessionSchema);
