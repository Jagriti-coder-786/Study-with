import mongoose from 'mongoose';

const userAchievementSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    achievementCode: {
      type: String,
      required: true,
      trim: true,
    },
    unlockedAt: {
      type: Date,
      default: () => new Date(),
    },
  },
  { timestamps: true }
);

userAchievementSchema.index({ userId: 1, achievementCode: 1 }, { unique: true });

export const UserAchievement = mongoose.model('UserAchievement', userAchievementSchema);
