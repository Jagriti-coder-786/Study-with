import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { StudyGoal } from '../src/models/StudyGoal.js';
import { MusicTrack } from '../src/models/MusicTrack.js';
import { MusicPlaylist } from '../src/models/MusicPlaylist.js';

const app = createApp();

const userA = {
  fullName: 'Music User A',
  username: 'music_user_a',
  email: 'music.a@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

const userB = {
  fullName: 'Music User B',
  username: 'music_user_b',
  email: 'music.b@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

async function cleanup() {
  const users = await User.find({ email: { $in: [userA.email, userB.email] } });
  const ids = users.map((u) => u._id);
  if (ids.length > 0) {
    await Promise.all([
      RefreshToken.deleteMany({ userId: { $in: ids } }),
      StudyGoal.deleteMany({ userId: { $in: ids } }),
      MusicTrack.deleteMany({ userId: { $in: ids } }),
      MusicPlaylist.deleteMany({ userId: { $in: ids } }),
      User.deleteMany({ _id: { $in: ids } }),
    ]);
  }
}

describe('Personal Music Library API', () => {
  let tokenA;
  let tokenB;

  beforeAll(async () => {
    await connectDB();
  });

  beforeEach(async () => {
    await cleanup();
    const rA = await request(app).post('/api/v1/auth/register').send(userA);
    const rB = await request(app).post('/api/v1/auth/register').send(userB);
    tokenA = rA.body.data.accessToken;
    tokenB = rB.body.data.accessToken;
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDB();
  });

  it('uploads audio, rejects unsupported MIME, toggles favorite, manages playlists, and isolates users', async () => {
    // Reject unsupported format
    const badRes = await request(app)
      .post('/api/v1/music/tracks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Bad File',
        mimeType: 'application/x-msdownload',
        base64Data: Buffer.from('fake').toString('base64'),
      });
    expect(badRes.status).toBe(400);

    // Upload valid MP3
    const upRes = await request(app)
      .post('/api/v1/music/tracks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Midnight Lo-fi',
        genre: 'Lo-fi',
        mimeType: 'audio/mpeg',
        base64Data: Buffer.from('ID3mockmp3data').toString('base64'),
      });
    expect(upRes.status).toBe(201);
    const trackId = upRes.body.data.track.id;

    // User B cannot stream or delete User A's track
    const bStream = await request(app)
      .get(`/api/v1/music/tracks/${trackId}/stream`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bStream.status).toBe(404);

    // Toggle favorite
    const favRes = await request(app)
      .patch(`/api/v1/music/tracks/${trackId}/favorite`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(favRes.status).toBe(200);
    expect(favRes.body.data.track.isFavorite).toBe(true);

    // Create playlist
    const plRes = await request(app)
      .post('/api/v1/music/playlists')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Late Night Study', trackIds: [trackId] });
    expect(plRes.status).toBe(201);

    // Delete track
    const delRes = await request(app)
      .delete(`/api/v1/music/tracks/${trackId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delRes.status).toBe(200);
  });
});
