import mongoose from 'mongoose';

const xpTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    sourceType: {
      type: String,
      enum: ['session', 'task', 'goal', 'streak', 'achievement'],
      required: true,
    },
    sourceId: {
      type: String,
      default: '',
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

xpTransactionSchema.index({ userId: 1, createdAt: -1 });

export const XPTransaction = mongoose.model('XPTransaction', xpTransactionSchema);
