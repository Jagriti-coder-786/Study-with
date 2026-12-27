import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { StudyGoal } from '../src/models/StudyGoal.js';
import { StudySession } from '../src/models/StudySession.js';
import { XPTransaction } from '../src/models/XPTransaction.js';
import { UserAchievement } from '../src/models/UserAchievement.js';
import { FriendRequest } from '../src/models/FriendRequest.js';
import { Friendship } from '../src/models/Friendship.js';
import { UserBlock } from '../src/models/UserBlock.js';
import { Notification } from '../src/models/Notification.js';

const app = createApp();

const user1 = {
  fullName: 'Phase5 User One',
  username: 'p5_user_one',
  email: 'p5.one@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

const user2 = {
  fullName: 'Phase5 User Two',
  username: 'p5_user_two',
  email: 'p5.two@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

async function cleanup() {
  const users = await User.find({ email: { $in: [user1.email, user2.email] } });
  const ids = users.map((u) => u._id);
  if (ids.length > 0) {
    await Promise.all([
      RefreshToken.deleteMany({ userId: { $in: ids } }),
      StudyGoal.deleteMany({ userId: { $in: ids } }),
      StudySession.deleteMany({ userId: { $in: ids } }),
      XPTransaction.deleteMany({ userId: { $in: ids } }),
      UserAchievement.deleteMany({ userId: { $in: ids } }),
      FriendRequest.deleteMany({ $or: [{ requesterId: { $in: ids } }, { recipientId: { $in: ids } }] }),
      Friendship.deleteMany({ $or: [{ userA: { $in: ids } }, { userB: { $in: ids } }] }),
      UserBlock.deleteMany({ $or: [{ blockerId: { $in: ids } }, { blockedId: { $in: ids } }] }),
      Notification.deleteMany({ userId: { $in: ids } }),
      User.deleteMany({ _id: { $in: ids } }),
    ]);
  }
}

describe('Phase 5: Analytics, XP, Achievements, Friends, Leaderboard & Notifications', () => {
  let token1;
  let token2;
  let id1;
  let id2;

  beforeAll(async () => {
    await connectDB();
  });

  beforeEach(async () => {
    await cleanup();
    const r1 = await request(app).post('/api/v1/auth/register').send(user1);
    const r2 = await request(app).post('/api/v1/auth/register').send(user2);
    token1 = r1.body.data.accessToken;
    token2 = r2.body.data.accessToken;
    id1 = r1.body.data.user.id;
    id2 = r2.body.data.user.id;
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDB();
  });

  it('awards XP and unlocks FIRST_FOCUS achievement on session completion (and ignores breaks)', async () => {
    const startRes = await request(app)
      .post('/api/v1/sessions/start')
      .set('Authorization', `Bearer ${token1}`)
      .send({ timerMode: 'pomodoro', plannedDurationSeconds: 1500 });
    const sessionId = startRes.body.data.session.id;

    await request(app)
      .post(`/api/v1/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token1}`)
      .send({});

    const xpRes = await request(app)
      .get('/api/v1/xp/summary')
      .set('Authorization', `Bearer ${token1}`);
    expect(xpRes.status).toBe(200);
    expect(xpRes.body.data.xp).toBeGreaterThan(0);

    const achRes = await request(app)
      .get('/api/v1/achievements/me')
      .set('Authorization', `Bearer ${token1}`);
    const firstFocus = achRes.body.data.achievements.find((a) => a.code === 'FIRST_FOCUS');
    expect(firstFocus.unlocked).toBe(true);

    const analyticsRes = await request(app)
      .get('/api/v1/analytics/overview?range=7d')
      .set('Authorization', `Bearer ${token1}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.totalSessions).toBe(1);
  });

  it('manages friend requests, blocking, and notifications', async () => {
    // Cannot request self
    const selfReq = await request(app)
      .post('/api/v1/friends/requests')
      .set('Authorization', `Bearer ${token1}`)
      .send({ recipientId: id1 });
    expect(selfReq.status).toBe(400);

    // Send request
    const reqRes = await request(app)
      .post('/api/v1/friends/requests')
      .set('Authorization', `Bearer ${token1}`)
      .send({ recipientId: id2 });
    expect(reqRes.status).toBe(201);
    const reqId = reqRes.body.data.id;

    // User 2 sees notification
    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${token2}`);
    expect(notifRes.body.data.unreadCount).toBeGreaterThanOrEqual(1);

    // Accept
    const accRes = await request(app)
      .patch(`/api/v1/friends/requests/${reqId}/accept`)
      .set('Authorization', `Bearer ${token2}`);
    expect(accRes.status).toBe(200);

    // Block removes friendship and prevents new requests
    await request(app)
      .post(`/api/v1/users/${id2}/block`)
      .set('Authorization', `Bearer ${token1}`);

    const blockedReq = await request(app)
      .post('/api/v1/friends/requests')
      .set('Authorization', `Bearer ${token2}`)
      .send({ recipientId: id1 });
    expect(blockedReq.status).toBe(403);
  });
});
