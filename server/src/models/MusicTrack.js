import mongoose from 'mongoose';

const musicTrackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    artist: {
      type: String,
      default: 'Personal Upload',
      trim: true,
      maxlength: 100,
    },
    genre: {
      type: String,
      enum: ['Lo-fi', 'Piano', 'Instrumental', 'Ambient', 'Nature', 'Focus'],
      default: 'Lo-fi',
    },
    mimeType: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
    },
    storagePath: {
      type: String,
      required: true,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

musicTrackSchema.index({ userId: 1, createdAt: -1 });

export const MusicTrack = mongoose.model('MusicTrack', musicTrackSchema);
