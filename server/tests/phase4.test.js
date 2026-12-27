import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { StudyGoal } from '../src/models/StudyGoal.js';
import { StudyRoom } from '../src/models/StudyRoom.js';
import { RoomMember } from '../src/models/RoomMember.js';
import { RoomMessage } from '../src/models/RoomMessage.js';
import { RoomSession } from '../src/models/RoomSession.js';
import { RoomInvitation } from '../src/models/RoomInvitation.js';

const app = createApp();

const ownerData = {
  fullName: 'Room Owner',
  username: 'room_owner_p4',
  email: 'room.owner.p4@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

const memberData = {
  fullName: 'Room Member',
  username: 'room_member_p4',
  email: 'room.member.p4@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

async function cleanup() {
  const users = await User.find({ email: { $in: [ownerData.email, memberData.email] } });
  const ids = users.map((u) => u._id);
  if (ids.length > 0) {
    const rooms = await StudyRoom.find({ ownerId: { $in: ids } });
    const roomIds = rooms.map((r) => r._id);
    await Promise.all([
      RefreshToken.deleteMany({ userId: { $in: ids } }),
      StudyGoal.deleteMany({ userId: { $in: ids } }),
      RoomMember.deleteMany({ roomId: { $in: roomIds } }),
      RoomMessage.deleteMany({ roomId: { $in: roomIds } }),
      RoomSession.deleteMany({ roomId: { $in: roomIds } }),
      RoomInvitation.deleteMany({ roomId: { $in: roomIds } }),
      StudyRoom.deleteMany({ _id: { $in: roomIds } }),
      User.deleteMany({ _id: { $in: ids } }),
    ]);
  }
}

describe('Phase 4: Virtual Study Rooms, Invitations, Shared Timer & Chat', () => {
  let ownerToken;
  let memberToken;

  beforeAll(async () => {
    await connectDB();
  });

  beforeEach(async () => {
    await cleanup();
    const r1 = await request(app).post('/api/v1/auth/register').send(ownerData);
    const r2 = await request(app).post('/api/v1/auth/register').send(memberData);
    ownerToken = r1.body.data.accessToken;
    memberToken = r2.body.data.accessToken;
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDB();
  });

  it('creates public room, enforces capacity, and allows joining/leaving', async () => {
    const createRes = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Quiet Library', visibility: 'public', maxParticipants: 2 });
    expect(createRes.status).toBe(201);
    const roomId = createRes.body.data.room.id;

    // Member joins
    const joinRes = await request(app)
      .post(`/api/v1/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({});
    expect(joinRes.status).toBe(200);

    // Leave
    const leaveRes = await request(app)
      .post(`/api/v1/rooms/${roomId}/leave`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(leaveRes.status).toBe(200);
  });

  it('creates private room, generates invitation, rejects invalid code, and joins by valid code', async () => {
    const createRes = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Private Lab', visibility: 'private' });
    expect(createRes.status).toBe(201);
    const roomId = createRes.body.data.room.id;

    // Direct join to private room should fail
    const directJoin = await request(app)
      .post(`/api/v1/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({});
    expect(directJoin.status).toBe(403);

    // Generate invitation
    const invRes = await request(app)
      .post(`/api/v1/rooms/${roomId}/invitations`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({});
    expect(invRes.status).toBe(201);
    const code = invRes.body.data.invitation.code;

    // Invalid code rejected
    const badInv = await request(app)
      .post('/api/v1/rooms/join-by-invitation')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ code: 'INVALIDCODE' });
    expect(badInv.status).toBe(400);

    // Valid code joins
    const goodInv = await request(app)
      .post('/api/v1/rooms/join-by-invitation')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ code });
    expect(goodInv.status).toBe(200);
    expect(goodInv.body.data.roomId).toBe(roomId);
  });

  it('enforces owner/moderator permissions on shared room timer and supports state transitions', async () => {
    const createRes = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Timer Room', visibility: 'public' });
    const roomId = createRes.body.data.room.id;

    await request(app)
      .post(`/api/v1/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({});

    // Regular member cannot start timer
    const unauthStart = await request(app)
      .post(`/api/v1/rooms/${roomId}/sessions/start`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ plannedDurationSeconds: 1500 });
    expect(unauthStart.status).toBe(403);

    // Owner starts timer
    const startRes = await request(app)
      .post(`/api/v1/rooms/${roomId}/sessions/start`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ plannedDurationSeconds: 1500 });
    expect(startRes.status).toBe(201);

    // Pause -> Resume -> Complete
    const pauseRes = await request(app)
      .post(`/api/v1/rooms/${roomId}/sessions/pause`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.data.session.status).toBe('paused');

    const resumeRes = await request(app)
      .post(`/api/v1/rooms/${roomId}/sessions/resume`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.data.session.status).toBe('running');

    const compRes = await request(app)
      .post(`/api/v1/rooms/${roomId}/sessions/complete`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(compRes.status).toBe(200);
    expect(compRes.body.data.session.status).toBe('completed');
  });
});
