import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { StudyRoom } from '../models/StudyRoom.js';
import { RoomMember } from '../models/RoomMember.js';
import { RoomMessage } from '../models/RoomMessage.js';
import { RoomSession } from '../models/RoomSession.js';
import { RoomInvitation } from '../models/RoomInvitation.js';
import { ApiError } from '../utils/ApiError.js';
import { hashToken } from '../utils/tokens.js';

function sanitizeText(text) {
  return String(text || '')
    .replace(/[<>]/g, '')
    .trim();
}

function formatRoom(r, memberCount = 0) {
  return {
    id: r._id.toString(),
    name: r.name,
    description: r.description,
    ownerId: r.ownerId.toString(),
    subjectId: r.subjectId ? r.subjectId.toString() : null,
    visibility: r.visibility,
    hasPassword: Boolean(r.passwordHash),
    maxParticipants: r.maxParticipants,
    status: r.status,
    roomGoal: r.roomGoal,
    settings: r.settings,
    memberCount,
    createdAt: r.createdAt,
  };
}

export async function requireRoomMember(roomId, userId) {
  const member = await RoomMember.findOne({
    roomId,
    userId,
    membershipStatus: 'active',
  });
  if (!member) {
    throw new ApiError(403, 'You are not an active member of this room');
  }
  return member;
}

export async function requireRoomModerator(roomId, userId) {
  const member = await requireRoomMember(roomId, userId);
  if (member.role !== 'owner' && member.role !== 'moderator') {
    throw new ApiError(403, 'Only room owners or moderators can perform this action');
  }
  return member;
}

export async function listPublicRooms({ search = '', subjectId } = {}) {
  const query = { visibility: 'public', status: 'active' };
  if (search.trim()) {
    query.name = { $regex: search.trim(), $options: 'i' };
  }
  if (subjectId) {
    query.subjectId = subjectId;
  }

  const rooms = await StudyRoom.find(query).sort({ createdAt: -1 }).limit(50).lean();
  const roomIds = rooms.map((r) => r._id);

  const counts = await RoomMember.aggregate([
    { $match: { roomId: { $in: roomIds }, membershipStatus: 'active' } },
    { $group: { _id: '$roomId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  return rooms.map((r) => formatRoom(r, countMap.get(r._id.toString()) || 0));
}

export async function createRoom(userId, data) {
  const passwordHash = data.password ? await bcrypt.hash(data.password, 10) : null;

  const room = await StudyRoom.create({
    name: data.name,
    description: data.description || '',
    ownerId: userId,
    subjectId: data.subjectId || null,
    visibility: data.visibility || 'public',
    passwordHash,
    maxParticipants: data.maxParticipants || 20,
    roomGoal: data.roomGoal || '',
  });

  await RoomMember.create({
    roomId: room._id,
    userId,
    role: 'owner',
    membershipStatus: 'active',
  });

  return formatRoom(room, 1);
}

export async function getRoomDetails(roomId, userId) {
  const room = await StudyRoom.findById(roomId).select('+passwordHash').lean();
  if (!room || room.status !== 'active') {
    throw new ApiError(404, 'Study room not found');
  }

  const member = await RoomMember.findOne({
    roomId,
    userId,
    membershipStatus: 'active',
  }).lean();

  if (room.visibility === 'private' && !member) {
    throw new ApiError(403, 'Private room requires membership or invitation');
  }

  const memberCount = await RoomMember.countDocuments({ roomId, membershipStatus: 'active' });
  return {
    ...formatRoom(room, memberCount),
    myRole: member?.role || null,
  };
}

export async function updateRoom(roomId, userId, data) {
  const member = await requireRoomMember(roomId, userId);
  if (member.role !== 'owner') {
    throw new ApiError(403, 'Only the room owner can update room settings');
  }

  const updates = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.description !== undefined) updates.description = data.description;
  if (data.visibility !== undefined) updates.visibility = data.visibility;
  if (data.maxParticipants !== undefined) updates.maxParticipants = data.maxParticipants;
  if (data.roomGoal !== undefined) updates.roomGoal = data.roomGoal;
  if (data.password !== undefined) {
    updates.passwordHash = data.password ? await bcrypt.hash(data.password, 10) : null;
  }

  const room = await StudyRoom.findByIdAndUpdate(
    roomId,
    { $set: updates },
    { new: true, runValidators: true }
  ).lean();

  const memberCount = await RoomMember.countDocuments({ roomId, membershipStatus: 'active' });
  return formatRoom(room, memberCount);
}

export async function deleteRoom(roomId, userId) {
  const room = await StudyRoom.findById(roomId);
  if (!room) throw new ApiError(404, 'Study room not found');
  if (room.ownerId.toString() !== userId.toString()) {
    throw new ApiError(403, 'Only the room owner can delete this room');
  }
  room.status = 'archived';
  await room.save();
}

export async function joinRoom(roomId, userId, { password } = {}) {
  const room = await StudyRoom.findById(roomId).select('+passwordHash');
  if (!room || room.status !== 'active') {
    throw new ApiError(404, 'Study room not found');
  }

  const existing = await RoomMember.findOne({ roomId, userId });
  if (existing && existing.membershipStatus === 'active') {
    return { alreadyMember: true, role: existing.role };
  }

  if (room.visibility === 'private') {
    throw new ApiError(403, 'Private rooms require an invitation code');
  }

  if (room.passwordHash) {
    if (!password) throw new ApiError(403, 'Room password is required');
    const ok = await bcrypt.compare(password, room.passwordHash);
    if (!ok) throw new ApiError(403, 'Incorrect room password');
  }

  const activeCount = await RoomMember.countDocuments({ roomId, membershipStatus: 'active' });
  if (activeCount >= room.maxParticipants) {
    throw new ApiError(409, 'Study room has reached maximum capacity');
  }

  if (existing) {
    existing.membershipStatus = 'active';
    existing.joinedAt = new Date();
    existing.lastActiveAt = new Date();
    await existing.save();
    return { alreadyMember: false, role: existing.role };
  }

  await RoomMember.create({
    roomId,
    userId,
    role: 'member',
    membershipStatus: 'active',
  });
  return { alreadyMember: false, role: 'member' };
}

export async function leaveRoom(roomId, userId) {
  const member = await RoomMember.findOne({ roomId, userId, membershipStatus: 'active' });
  if (!member) throw new ApiError(404, 'Active membership not found');

  member.membershipStatus = 'left';
  await member.save();
}

export async function listRoomMembers(roomId, userId) {
  await requireRoomMember(roomId, userId);
  const members = await RoomMember.find({ roomId, membershipStatus: 'active' })
    .populate('userId', 'fullName username avatar')
    .sort({ joinedAt: 1 })
    .lean();

  return members.map((m) => ({
    userId: m.userId._id.toString(),
    fullName: m.userId.fullName,
    username: m.userId.username,
    avatar: m.userId.avatar,
    role: m.role,
    joinedAt: m.joinedAt,
  }));
}

export async function createInvitation(roomId, userId, { expiresInHours = 24, maxUses = 25 } = {}) {
  await requireRoomModerator(roomId, userId);
  const rawCode = crypto.randomBytes(6).toString('hex').toUpperCase();
  const invitationCodeHash = hashToken(rawCode);

  const inv = await RoomInvitation.create({
    roomId,
    invitedBy: userId,
    invitationCodeHash,
    expiresAt: new Date(Date.now() + expiresInHours * 3600 * 1000),
    maxUses,
  });

  return {
    id: inv._id.toString(),
    code: rawCode,
    expiresAt: inv.expiresAt,
    maxUses: inv.maxUses,
  };
}

export async function joinByInvitation(userId, code) {
  const invitationCodeHash = hashToken(code.trim().toUpperCase());
  const inv = await RoomInvitation.findOne({
    invitationCodeHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!inv) {
    throw new ApiError(400, 'Invalid or expired invitation code');
  }
  if (inv.usageCount >= inv.maxUses) {
    throw new ApiError(409, 'Invitation has reached its maximum uses');
  }

  const room = await StudyRoom.findById(inv.roomId);
  if (!room || room.status !== 'active') {
    throw new ApiError(404, 'Study room is no longer active');
  }

  const existing = await RoomMember.findOne({ roomId: room._id, userId });
  if (!existing || existing.membershipStatus !== 'active') {
    const activeCount = await RoomMember.countDocuments({
      roomId: room._id,
      membershipStatus: 'active',
    });
    if (activeCount >= room.maxParticipants) {
      throw new ApiError(409, 'Study room has reached maximum capacity');
    }

    if (existing) {
      existing.membershipStatus = 'active';
      existing.joinedAt = new Date();
      await existing.save();
    } else {
      await RoomMember.create({
        roomId: room._id,
        userId,
        role: 'member',
        membershipStatus: 'active',
      });
    }

    inv.usageCount += 1;
    await inv.save();
  }

  return { roomId: room._id.toString() };
}

export async function revokeInvitation(roomId, userId, invitationId) {
  await requireRoomModerator(roomId, userId);
  const inv = await RoomInvitation.findOneAndUpdate(
    { _id: invitationId, roomId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { new: true }
  );
  if (!inv) throw new ApiError(404, 'Invitation not found');
}

export async function listMessages(roomId, userId, { limit = 50 } = {}) {
  await requireRoomMember(roomId, userId);
  const messages = await RoomMessage.find({ roomId, deletedAt: null })
    .populate('senderId', 'fullName username avatar')
    .sort({ createdAt: -1 })
    .limit(Math.min(100, Number(limit) || 50))
    .lean();

  return messages.reverse().map((m) => ({
    id: m._id.toString(),
    roomId: m.roomId.toString(),
    sender: {
      id: m.senderId._id.toString(),
      fullName: m.senderId.fullName,
      username: m.senderId.username,
      avatar: m.senderId.avatar,
    },
    content: m.content,
    messageType: m.messageType,
    createdAt: m.createdAt,
  }));
}

export async function createMessage(roomId, userId, content) {
  await requireRoomMember(roomId, userId);
  const sanitized = sanitizeText(content);
  if (!sanitized) throw new ApiError(400, 'Message cannot be empty');
  if (sanitized.length > 1000) throw new ApiError(400, 'Message exceeds 1000 characters');

  const msg = await RoomMessage.create({
    roomId,
    senderId: userId,
    content: sanitized,
    messageType: 'chat',
  });
  await msg.populate('senderId', 'fullName username avatar');

  return {
    id: msg._id.toString(),
    roomId: msg.roomId.toString(),
    sender: {
      id: msg.senderId._id.toString(),
      fullName: msg.senderId.fullName,
      username: msg.senderId.username,
      avatar: msg.senderId.avatar,
    },
    content: msg.content,
    messageType: msg.messageType,
    createdAt: msg.createdAt,
  };
}

export async function deleteMessage(roomId, userId, messageId) {
  const member = await requireRoomMember(roomId, userId);
  const msg = await RoomMessage.findOne({ _id: messageId, roomId, deletedAt: null });
  if (!msg) throw new ApiError(404, 'Message not found');

  const isOwnerOrMod = member.role === 'owner' || member.role === 'moderator';
  if (msg.senderId.toString() !== userId.toString() && !isOwnerOrMod) {
    throw new ApiError(403, 'You do not have permission to delete this message');
  }

  msg.deletedAt = new Date();
  await msg.save();
}

function formatRoomSession(s) {
  return {
    id: s._id.toString(),
    roomId: s.roomId.toString(),
    ownerId: s.ownerId.toString(),
    sessionType: s.sessionType,
    status: s.status,
    startedAt: s.startedAt,
    plannedDurationSeconds: s.plannedDurationSeconds,
    pausedAt: s.pausedAt,
    pausedDurationSeconds: s.pausedDurationSeconds,
    completedAt: s.completedAt,
  };
}

export async function startRoomSession(roomId, userId, { sessionType = 'focus', plannedDurationSeconds = 1500 } = {}) {
  await requireRoomModerator(roomId, userId);
  const existing = await RoomSession.findOne({
    roomId,
    status: { $in: ['running', 'paused'] },
  });
  if (existing) {
    throw new ApiError(409, 'A room timer session is already active');
  }

  const session = await RoomSession.create({
    roomId,
    ownerId: userId,
    sessionType,
    status: 'running',
    startedAt: new Date(),
    plannedDurationSeconds,
  });

  return formatRoomSession(session);
}

export async function pauseRoomSession(roomId, userId) {
  await requireRoomModerator(roomId, userId);
  const session = await RoomSession.findOne({ roomId, status: 'running' });
  if (!session) throw new ApiError(400, 'No running room timer to pause');

  session.status = 'paused';
  session.pausedAt = new Date();
  await session.save();
  return formatRoomSession(session);
}

export async function resumeRoomSession(roomId, userId) {
  await requireRoomModerator(roomId, userId);
  const session = await RoomSession.findOne({ roomId, status: 'paused' });
  if (!session) throw new ApiError(400, 'No paused room timer to resume');

  const now = new Date();
  if (session.pausedAt) {
    session.pausedDurationSeconds += Math.max(0, Math.floor((now - session.pausedAt) / 1000));
  }
  session.status = 'running';
  session.pausedAt = null;
  await session.save();
  return formatRoomSession(session);
}

export async function completeRoomSession(roomId, userId) {
  await requireRoomModerator(roomId, userId);
  const session = await RoomSession.findOne({
    roomId,
    status: { $in: ['running', 'paused'] },
  });
  if (!session) {
    const lastCompleted = await RoomSession.findOne({ roomId, status: 'completed' }).sort({
      completedAt: -1,
    });
    if (lastCompleted) return formatRoomSession(lastCompleted);
    throw new ApiError(400, 'No active room timer to complete');
  }

  const now = new Date();
  if (session.status === 'paused' && session.pausedAt) {
    session.pausedDurationSeconds += Math.max(0, Math.floor((now - session.pausedAt) / 1000));
  }
  session.status = 'completed';
  session.completedAt = now;
  session.pausedAt = null;
  await session.save();
  return formatRoomSession(session);
}

export async function getActiveRoomSession(roomId, userId) {
  await requireRoomMember(roomId, userId);
  const session = await RoomSession.findOne({
    roomId,
    status: { $in: ['running', 'paused'] },
  }).lean();
  return session ? formatRoomSession(session) : null;
}

export async function getRoomSessionHistory(roomId, userId) {
  await requireRoomMember(roomId, userId);
  const sessions = await RoomSession.find({ roomId, status: 'completed' })
    .sort({ completedAt: -1 })
    .limit(30)
    .lean();
  return sessions.map(formatRoomSession);
}
