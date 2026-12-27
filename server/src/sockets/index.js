import { Server } from 'socket.io';
import { z } from 'zod';
import { env } from '../config/env.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { User } from '../models/User.js';
import {
  requireRoomMember,
  createMessage,
  startRoomSession,
  pauseRoomSession,
  resumeRoomSession,
  completeRoomSession,
  getActiveRoomSession,
  updateRoom,
} from '../services/room.service.js';
import {
  addPresence,
  updatePresenceStatus,
  removeSocketPresence,
  getRoomPresence,
} from './presence.js';

const messageRateMap = new Map(); // userId -> number[] timestamps

function checkRateLimit(userId, limit = 15, windowMs = 10000) {
  const now = Date.now();
  const key = userId.toString();
  const recent = (messageRateMap.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) return false;
  recent.push(now);
  messageRateMap.set(key, recent);
  return true;
}

export function initSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  // Socket.IO JWT Authentication
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) return next(new Error('Authentication required'));

      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (!user || user.accountStatus !== 'active') {
        return next(new Error('Account not active'));
      }
      socket.user = user;
      socket.joinedRooms = new Set();
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();

    socket.on('room:join', async ({ roomId }) => {
      try {
        await requireRoomMember(roomId, userId);
        socket.join(roomId);
        socket.joinedRooms.add(roomId);

        const members = addPresence(roomId, socket.user, socket.id);
        const activeTimer = await getActiveRoomSession(roomId, userId);

        socket.emit('room:joined', { roomId, members, timer: activeTimer });
        io.to(roomId).emit('room:members:update', { roomId, members });
        socket.to(roomId).emit('room:notification', {
          roomId,
          message: `${socket.user.fullName} joined the room`,
        });
      } catch (err) {
        socket.emit('room:error', { message: err.message || 'Could not join room' });
      }
    });

    socket.on('room:leave', ({ roomId }) => {
      socket.leave(roomId);
      socket.joinedRooms.delete(roomId);
      const members = removeSocketPresence(roomId, userId, socket.id);
      socket.emit('room:left', { roomId });
      io.to(roomId).emit('room:members:update', { roomId, members });
    });

    socket.on('room:status:update', async ({ roomId, status }) => {
      const parsed = z.enum(['Focusing', 'On Break', 'Away']).safeParse(status);
      if (!parsed.success) return;
      const members = updatePresenceStatus(roomId, userId, parsed.data);
      io.to(roomId).emit('room:members:update', { roomId, members });
      io.to(roomId).emit('room:status:update', { roomId, userId, status: parsed.data });
    });

    socket.on('room:message:send', async ({ roomId, content }) => {
      try {
        if (!checkRateLimit(userId)) {
          return socket.emit('room:error', { message: 'Rate limit exceeded. Slow down.' });
        }
        const message = await createMessage(roomId, userId, content);
        io.to(roomId).emit('room:message:new', { roomId, message });
      } catch (err) {
        socket.emit('room:error', { message: err.message || 'Could not send message' });
      }
    });

    socket.on('room:timer:start', async ({ roomId, sessionType, plannedDurationSeconds }) => {
      try {
        const session = await startRoomSession(roomId, userId, {
          sessionType,
          plannedDurationSeconds,
        });
        io.to(roomId).emit('room:timer:started', { roomId, timer: session });
        io.to(roomId).emit('room:timer:update', { roomId, timer: session });
      } catch (err) {
        socket.emit('room:error', { message: err.message || 'Could not start timer' });
      }
    });

    socket.on('room:timer:pause', async ({ roomId }) => {
      try {
        const session = await pauseRoomSession(roomId, userId);
        io.to(roomId).emit('room:timer:paused', { roomId, timer: session });
        io.to(roomId).emit('room:timer:update', { roomId, timer: session });
      } catch (err) {
        socket.emit('room:error', { message: err.message || 'Could not pause timer' });
      }
    });

    socket.on('room:timer:resume', async ({ roomId }) => {
      try {
        const session = await resumeRoomSession(roomId, userId);
        io.to(roomId).emit('room:timer:resumed', { roomId, timer: session });
        io.to(roomId).emit('room:timer:update', { roomId, timer: session });
      } catch (err) {
        socket.emit('room:error', { message: err.message || 'Could not resume timer' });
      }
    });

    socket.on('room:timer:complete', async ({ roomId }) => {
      try {
        const session = await completeRoomSession(roomId, userId);
        io.to(roomId).emit('room:timer:completed', { roomId, timer: session });
        io.to(roomId).emit('room:timer:update', { roomId, timer: null });
      } catch (err) {
        socket.emit('room:error', { message: err.message || 'Could not complete timer' });
      }
    });

    socket.on('room:goal:update', async ({ roomId, roomGoal }) => {
      try {
        const room = await updateRoom(roomId, userId, { roomGoal });
        io.to(roomId).emit('room:notification', {
          roomId,
          message: `Room goal updated: ${room.roomGoal}`,
        });
      } catch (err) {
        socket.emit('room:error', { message: err.message || 'Could not update room goal' });
      }
    });

    socket.on('disconnect', () => {
      for (const roomId of socket.joinedRooms) {
        const members = removeSocketPresence(roomId, userId, socket.id);
        io.to(roomId).emit('room:members:update', {
          roomId,
          members: members.length ? members : getRoomPresence(roomId),
        });
      }
    });
  });

  return io;
}
