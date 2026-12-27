import http from 'http';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { io as ioc } from '../../client/node_modules/socket.io-client/build/esm/index.js';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { initSocketIO } from '../src/sockets/index.js';
import { User } from '../src/models/User.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { StudyGoal } from '../src/models/StudyGoal.js';
import { StudyRoom } from '../src/models/StudyRoom.js';
import { RoomMember } from '../src/models/RoomMember.js';
import { RoomMessage } from '../src/models/RoomMessage.js';
import { RoomSession } from '../src/models/RoomSession.js';

const app = createApp();
let httpServer;
let ioServer;
let port;

const userA = {
  fullName: 'Alice Owner',
  username: 'alice_sock_p4',
  email: 'alice.sock.p4@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

const userB = {
  fullName: 'Bob Member',
  username: 'bob_sock_p4',
  email: 'bob.sock.p4@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

async function cleanup() {
  const users = await User.find({ email: { $in: [userA.email, userB.email] } });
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
      StudyRoom.deleteMany({ _id: { $in: roomIds } }),
      User.deleteMany({ _id: { $in: ids } }),
    ]);
  }
}

describe('Phase 4: Two-Client Socket.IO Real-Time Sync & Permissions', () => {
  let tokenA;
  let tokenB;

  beforeAll(async () => {
    await connectDB();
    httpServer = http.createServer(app);
    ioServer = initSocketIO(httpServer);
    await new Promise((resolve) => {
      httpServer.listen(0, () => {
        port = httpServer.address().port;
        resolve();
      });
    });
  });

  beforeEach(async () => {
    await cleanup();
    const rA = await request(app).post('/api/v1/auth/register').send(userA);
    const rB = await request(app).post('/api/v1/auth/register').send(userB);
    tokenA = rA.body.data.accessToken;
    tokenB = rB.body.data.accessToken;
  });

  afterAll(async () => {
    ioServer?.close();
    httpServer?.close();
    await cleanup();
    await disconnectDB();
  });

  it('rejects unauthenticated socket, syncs timer/chat/presence between two accounts, and blocks unauthorized timer control', async () => {
    // 1. Unauthenticated socket rejected
    await expect(
      new Promise((resolve, reject) => {
        const bad = ioc(`http://localhost:${port}`, { transports: ['websocket'] });
        bad.on('connect', () => {
          bad.close();
          resolve('connected');
        });
        bad.on('connect_error', (err) => {
          bad.close();
          reject(err);
        });
      })
    ).rejects.toThrow();

    // 2. Create room as Alice, join as Bob
    const createRes = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Two-Session Sync Room', visibility: 'public' });
    const roomId = createRes.body.data.room.id;

    await request(app)
      .post(`/api/v1/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({});

    const sockA = ioc(`http://localhost:${port}`, {
      auth: { token: tokenA },
      transports: ['websocket'],
    });
    const sockB = ioc(`http://localhost:${port}`, {
      auth: { token: tokenB },
      transports: ['websocket'],
    });

    await Promise.all([
      new Promise((res) => sockA.on('connect', res)),
      new Promise((res) => sockB.on('connect', res)),
    ]);

    // 3. Both join room
    const joinedA = new Promise((res) => sockA.once('room:joined', res));
    const joinedB = new Promise((res) => sockB.once('room:joined', res));
    sockA.emit('room:join', { roomId });
    sockB.emit('room:join', { roomId });
    await Promise.all([joinedA, joinedB]);

    // 4. Alice starts timer -> Bob receives room:timer:started
    const bobTimerStarted = new Promise((res) => sockB.once('room:timer:started', res));
    sockA.emit('room:timer:start', { roomId, sessionType: 'focus', plannedDurationSeconds: 1500 });
    const startedPayload = await bobTimerStarted;
    expect(startedPayload.timer.status).toBe('running');

    // 5. Bob (non-moderator) tries to pause -> receives room:error
    const bobError = new Promise((res) => sockB.once('room:error', res));
    sockB.emit('room:timer:pause', { roomId });
    const errPayload = await bobError;
    expect(errPayload.message).toMatch(/owner|moderator/i);

    // 6. Alice sends chat -> Bob receives room:message:new
    const bobMsg = new Promise((res) => sockB.once('room:message:new', res));
    sockA.emit('room:message:send', { roomId, content: 'Hello Bob!' });
    const msgPayload = await bobMsg;
    expect(msgPayload.message.content).toBe('Hello Bob!');

    sockA.close();
    sockB.close();
  });
});
