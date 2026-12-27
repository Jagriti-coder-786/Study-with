// In-memory presence manager (single-server; designed to swap to Redis adapter later)
const roomPresence = new Map(); // roomId -> Map<userId, { user, status, socketIds: Set, lastActiveAt }>

export function addPresence(roomId, user, socketId) {
  if (!roomPresence.has(roomId)) {
    roomPresence.set(roomId, new Map());
  }
  const members = roomPresence.get(roomId);
  const uid = user._id.toString();
  const existing = members.get(uid);

  if (existing) {
    existing.socketIds.add(socketId);
    existing.lastActiveAt = new Date().toISOString();
  } else {
    members.set(uid, {
      user: {
        userId: uid,
        fullName: user.fullName,
        username: user.username,
        avatar: user.avatar || '',
      },
      status: 'Focusing',
      socketIds: new Set([socketId]),
      lastActiveAt: new Date().toISOString(),
    });
  }
  return getRoomPresence(roomId);
}

export function updatePresenceStatus(roomId, userId, status) {
  const members = roomPresence.get(roomId);
  if (!members) return [];
  const entry = members.get(userId.toString());
  if (entry) {
    entry.status = status;
    entry.lastActiveAt = new Date().toISOString();
  }
  return getRoomPresence(roomId);
}

export function removeSocketPresence(roomId, userId, socketId) {
  const members = roomPresence.get(roomId);
  if (!members) return [];
  const uid = userId.toString();
  const entry = members.get(uid);
  if (entry) {
    entry.socketIds.delete(socketId);
    if (entry.socketIds.size === 0) {
      members.delete(uid);
    }
  }
  if (members.size === 0) {
    roomPresence.delete(roomId);
  }
  return getRoomPresence(roomId);
}

export function getRoomPresence(roomId) {
  const members = roomPresence.get(roomId);
  if (!members) return [];
  return Array.from(members.values()).map((m) => ({
    ...m.user,
    status: m.status,
    lastActiveAt: m.lastActiveAt,
  }));
}
