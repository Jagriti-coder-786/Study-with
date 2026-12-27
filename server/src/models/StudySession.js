import mongoose from 'mongoose';

const pauseIntervalSchema = new mongoose.Schema(
  {
    pausedAt: { type: Date, required: true },
    resumedAt: { type: Date, default: null },
  },
  { _id: false }
);

const studySessionSchema = new mongoose.Schema(
  {
    userId: {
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
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyTask',
      default: null,
    },
    sessionType: {
      type: String,
      enum: ['focus', 'break', 'pomodoro', 'custom', 'stopwatch'],
      default: 'focus',
    },
    timerMode: {
      type: String,
      enum: ['pomodoro', 'custom', 'stopwatch', 'short_break', 'long_break'],
      default: 'pomodoro',
    },
    status: {
      type: String,
      enum: ['running', 'paused', 'completed', 'cancelled', 'interrupted'],
      default: 'running',
    },
    startedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    resumedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    plannedDurationSeconds: {
      type: Number,
      min: 0,
      default: 1500,
    },
    focusedDurationSeconds: {
      type: Number,
      min: 0,
      default: 0,
    },
    pausedDurationSeconds: {
      type: Number,
      min: 0,
      default: 0,
    },
    pauseHistory: {
      type: [pauseIntervalSchema],
      default: [],
    },
    notes: {
      type: String,
      default: '',
      maxlength: 500,
      trim: true,
    },
    durationMinutes: {
      type: Number,
      min: 0,
      default: 0,
    },
    startTime: {
      type: Date,
      default: () => new Date(),
    },
    endTime: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

studySessionSchema.index({ userId: 1, status: 1, startedAt: -1 });

export const StudySession = mongoose.model('StudySession', studySessionSchema);
