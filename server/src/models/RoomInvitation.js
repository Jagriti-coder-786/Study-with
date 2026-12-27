import mongoose from 'mongoose';

const roomInvitationSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyRoom',
      required: true,
      index: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    invitationCodeHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    maxUses: {
      type: Number,
      min: 1,
      max: 100,
      default: 25,
    },
    usageCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

roomInvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RoomInvitation = mongoose.model('RoomInvitation', roomInvitationSchema);
