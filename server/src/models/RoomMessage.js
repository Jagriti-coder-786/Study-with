import mongoose from 'mongoose';

const roomMessageSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyRoom',
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 1000,
    },
    messageType: {
      type: String,
      enum: ['chat', 'system'],
      default: 'chat',
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

roomMessageSchema.index({ roomId: 1, createdAt: -1 });

export const RoomMessage = mongoose.model('RoomMessage', roomMessageSchema);
