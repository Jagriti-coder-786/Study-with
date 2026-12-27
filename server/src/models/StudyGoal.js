import mongoose from 'mongoose';

const studyGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    goalType: {
      type: String,
      enum: ['daily', 'weekly', 'subject'],
      default: 'daily',
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
    },
    periodKey: {
      type: String,
      required: true,
      default: () => new Date().toISOString().slice(0, 10),
    },
    timezone: {
      type: String,
      default: 'UTC',
    },
    dailyTargetMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 5000,
      default: 120,
    },
    targetDate: {
      type: Date,
      default: () => new Date(),
    },
  },
  { timestamps: true }
);

studyGoalSchema.index(
  { userId: 1, goalType: 1, periodKey: 1, subjectId: 1 },
  { unique: true }
);

export const StudyGoal = mongoose.model('StudyGoal', studyGoalSchema);
