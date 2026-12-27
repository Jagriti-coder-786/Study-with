import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { MusicTrack } from '../models/MusicTrack.js';
import { MusicPlaylist } from '../models/MusicPlaylist.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
router.use(requireAuth);

const ALLOWED_MIMES = new Set(['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm']);
const MAX_BYTES = 15 * 1024 * 1024; // 15 MB
const UPLOAD_ROOT = path.resolve('uploads', 'music');

const uploadSchema = z.object({
  title: z.string().trim().min(1).max(140),
  artist: z.string().trim().max(100).optional().default('Personal Upload'),
  genre: z.enum(['Lo-fi', 'Piano', 'Instrumental', 'Ambient', 'Nature', 'Focus']).optional().default('Lo-fi'),
  mimeType: z.string(),
  base64Data: z.string().min(1),
});

const playlistSchema = z.object({
  name: z.string().trim().min(1).max(80),
  trackIds: z.array(z.string()).optional().default([]),
});

function formatTrack(t) {
  return {
    id: t._id.toString(),
    title: t.title,
    artist: t.artist,
    genre: t.genre,
    mimeType: t.mimeType,
    sizeBytes: t.sizeBytes,
    isFavorite: t.isFavorite,
    createdAt: t.createdAt,
  };
}

router.get(
  '/tracks',
  asyncHandler(async (req, res) => {
    const tracks = await MusicTrack.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: { tracks: tracks.map(formatTrack) } });
  })
);

router.post(
  '/tracks',
  validate(uploadSchema),
  asyncHandler(async (req, res) => {
    const { title, artist, genre, mimeType, base64Data } = req.body;
    if (!ALLOWED_MIMES.has(mimeType)) {
      throw new ApiError(400, 'Unsupported audio format. Allowed: MP3, WAV, OGG, WEBM.');
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > MAX_BYTES) {
      throw new ApiError(413, 'Audio file exceeds 15 MB limit.');
    }

    const userDir = path.join(UPLOAD_ROOT, req.user._id.toString());
    fs.mkdirSync(userDir, { recursive: true });
    const safeName = `${crypto.randomUUID()}.audio`;
    const storagePath = path.join(userDir, safeName);
    fs.writeFileSync(storagePath, buffer);

    const track = await MusicTrack.create({
      userId: req.user._id,
      title,
      artist,
      genre,
      mimeType,
      sizeBytes: buffer.length,
      storagePath,
    });

    res.status(201).json({ success: true, data: { track: formatTrack(track) } });
  })
);

router.get(
  '/tracks/:id/stream',
  asyncHandler(async (req, res) => {
    const track = await MusicTrack.findOne({ _id: req.params.id, userId: req.user._id });
    if (!track) throw new ApiError(404, 'Track not found');
    if (!fs.existsSync(track.storagePath)) throw new ApiError(404, 'Audio file missing');
    res.setHeader('Content-Type', track.mimeType);
    res.sendFile(track.storagePath);
  })
);

router.patch(
  '/tracks/:id/favorite',
  asyncHandler(async (req, res) => {
    const track = await MusicTrack.findOne({ _id: req.params.id, userId: req.user._id });
    if (!track) throw new ApiError(404, 'Track not found');
    track.isFavorite = !track.isFavorite;
    await track.save();
    res.status(200).json({ success: true, data: { track: formatTrack(track) } });
  })
);

router.delete(
  '/tracks/:id',
  asyncHandler(async (req, res) => {
    const track = await MusicTrack.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!track) throw new ApiError(404, 'Track not found');
    if (fs.existsSync(track.storagePath)) {
      fs.unlinkSync(track.storagePath);
    }
    res.status(200).json({ success: true, message: 'Track deleted' });
  })
);

router.get(
  '/playlists',
  asyncHandler(async (req, res) => {
    const playlists = await MusicPlaylist.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({
      success: true,
      data: {
        playlists: playlists.map((p) => ({
          id: p._id.toString(),
          name: p.name,
          trackIds: p.trackIds.map((id) => id.toString()),
        })),
      },
    });
  })
);

router.post(
  '/playlists',
  validate(playlistSchema),
  asyncHandler(async (req, res) => {
    const playlist = await MusicPlaylist.create({
      userId: req.user._id,
      name: req.body.name,
      trackIds: req.body.trackIds,
    });
    res.status(201).json({
      success: true,
      data: {
        playlist: {
          id: playlist._id.toString(),
          name: playlist.name,
          trackIds: playlist.trackIds.map((id) => id.toString()),
        },
      },
    });
  })
);

router.delete(
  '/playlists/:id',
  asyncHandler(async (req, res) => {
    const result = await MusicPlaylist.deleteOne({ _id: req.params.id, userId: req.user._id });
    if (result.deletedCount === 0) throw new ApiError(404, 'Playlist not found');
    res.status(200).json({ success: true, message: 'Playlist deleted' });
  })
);

export default router;
