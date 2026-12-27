import mongoose from 'mongoose';

const musicPlaylistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    trackIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MusicTrack',
      },
    ],
  },
  { timestamps: true }
);

musicPlaylistSchema.index({ userId: 1, name: 1 });

export const MusicPlaylist = mongoose.model('MusicPlaylist', musicPlaylistSchema);
