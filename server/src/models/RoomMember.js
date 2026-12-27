import mongoose from 'mongoose';

const roomMemberSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyRoom',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['owner', 'moderator', 'member'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: () => new Date(),
    },
    lastActiveAt: {
      type: Date,
      default: () => new Date(),
    },
    membershipStatus: {
      type: String,
      enum: ['active', 'left'],
      default: 'active',
    },
  },
  { timestamps: true }
);

roomMemberSchema.index({ roomId: 1, userId: 1 }, { unique: true });

export const RoomMember = mongoose.model('RoomMember', roomMemberSchema);
