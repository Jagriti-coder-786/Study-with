import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { FriendRequest } from '../models/FriendRequest.js';
import { Friendship } from '../models/Friendship.js';
import { UserBlock } from '../models/UserBlock.js';
import { Notification } from '../models/Notification.js';
import { StudySession } from '../models/StudySession.js';
import { ApiError } from '../utils/ApiError.js';

function sortPair(id1, id2) {
  const a = id1.toString();
  const b = id2.toString();
  return a < b ? [a, b] : [b, a];
}

export async function searchUsers(currentUserId, q = '') {
  if (!q.trim()) return [];
  const blocks = await UserBlock.find({
    $or: [{ blockerId: currentUserId }, { blockedId: currentUserId }],
  }).lean();
  const blockedIds = new Set(
    blocks.flatMap((b) => [b.blockerId.toString(), b.blockedId.toString()])
  );

  const users = await User.find({
    _id: { $ne: currentUserId },
    accountStatus: 'active',
    profileVisibility: { $ne: 'private' },
    $or: [
      { username: { $regex: q.trim(), $options: 'i' } },
      { fullName: { $regex: q.trim(), $options: 'i' } },
    ],
  })
    .select('fullName username avatar bio level')
    .limit(20)
    .lean();

  return users
    .filter((u) => !blockedIds.has(u._id.toString()))
    .map((u) => ({
      id: u._id.toString(),
      fullName: u.fullName,
      username: u.username,
      avatar: u.avatar,
      bio: u.bio,
      level: u.level || 1,
    }));
}

export async function sendFriendRequest(requesterId, recipientId) {
  if (requesterId.toString() === recipientId.toString()) {
    throw new ApiError(400, 'You cannot send a friend request to yourself');
  }

  const recipient = await User.findById(recipientId);
  if (!recipient || recipient.accountStatus !== 'active') {
    throw new ApiError(404, 'User not found');
  }

  const blocked = await UserBlock.findOne({
    $or: [
      { blockerId: requesterId, blockedId: recipientId },
      { blockerId: recipientId, blockedId: requesterId },
    ],
  });
  if (blocked) {
    throw new ApiError(403, 'Cannot send friend request due to block settings');
  }

  const [userA, userB] = sortPair(requesterId, recipientId);
  const alreadyFriends = await Friendship.findOne({ userA, userB });
  if (alreadyFriends) {
    throw new ApiError(409, 'You are already friends');
  }

  const existingReq = await FriendRequest.findOne({
    $or: [
      { requesterId, recipientId, status: 'pending' },
      { requesterId: recipientId, recipientId: requesterId, status: 'pending' },
    ],
  });
  if (existingReq) {
    throw new ApiError(409, 'A pending friend request already exists');
  }

  const reqDoc = await FriendRequest.create({
    requesterId,
    recipientId,
    status: 'pending',
  });

  await Notification.create({
    userId: recipientId,
    type: 'friend_request',
    title: 'New Friend Request',
    message: 'Someone sent you a friend request.',
    metadata: { requestId: reqDoc._id.toString() },
  });

  return { id: reqDoc._id.toString(), status: reqDoc.status };
}

export async function listFriendRequests(userId) {
  const [incoming, outgoing] = await Promise.all([
    FriendRequest.find({ recipientId: userId, status: 'pending' })
      .populate('requesterId', 'fullName username avatar')
      .lean(),
    FriendRequest.find({ requesterId: userId, status: 'pending' })
      .populate('recipientId', 'fullName username avatar')
      .lean(),
  ]);

  return {
    incoming: incoming.map((r) => ({
      id: r._id.toString(),
      user: {
        id: r.requesterId._id.toString(),
        fullName: r.requesterId.fullName,
        username: r.requesterId.username,
        avatar: r.requesterId.avatar,
      },
      createdAt: r.createdAt,
    })),
    outgoing: outgoing.map((r) => ({
      id: r._id.toString(),
      user: {
        id: r.recipientId._id.toString(),
        fullName: r.recipientId.fullName,
        username: r.recipientId.username,
        avatar: r.recipientId.avatar,
      },
      createdAt: r.createdAt,
    })),
  };
}

export async function respondFriendRequest(userId, requestId, action) {
  const reqDoc = await FriendRequest.findOne({
    _id: requestId,
    recipientId: userId,
    status: 'pending',
  });
  if (!reqDoc) throw new ApiError(404, 'Friend request not found');

  reqDoc.status = action === 'accept' ? 'accepted' : 'rejected';
  await reqDoc.save();

  if (action === 'accept') {
    const [userA, userB] = sortPair(reqDoc.requesterId, reqDoc.recipientId);
    await Friendship.updateOne(
      { userA, userB },
      { $setOnInsert: { userA, userB } },
      { upsert: true }
    );
    await Notification.create({
      userId: reqDoc.requesterId,
      type: 'friend_accepted',
      title: 'Friend Request Accepted',
      message: 'Your friend request was accepted.',
    });
  }
}

export async function cancelFriendRequest(userId, requestId) {
  const res = await FriendRequest.deleteOne({
    _id: requestId,
    requesterId: userId,
    status: 'pending',
  });
  if (res.deletedCount === 0) throw new ApiError(404, 'Pending request not found');
}

export async function listFriends(userId) {
  const friendships = await Friendship.find({
    $or: [{ userA: userId }, { userB: userId }],
  })
    .populate('userA', 'fullName username avatar level')
    .populate('userB', 'fullName username avatar level')
    .lean();

  return friendships.map((f) => {
    const other = f.userA._id.toString() === userId.toString() ? f.userB : f.userA;
    return {
      id: other._id.toString(),
      fullName: other.fullName,
      username: other.username,
      avatar: other.avatar,
      level: other.level || 1,
    };
  });
}

export async function removeFriend(userId, friendId) {
  const [userA, userB] = sortPair(userId, friendId);
  const res = await Friendship.deleteOne({ userA, userB });
  if (res.deletedCount === 0) throw new ApiError(404, 'Friendship not found');
}

export async function blockUser(blockerId, blockedId) {
  if (blockerId.toString() === blockedId.toString()) {
    throw new ApiError(400, 'Cannot block yourself');
  }
  await UserBlock.updateOne(
    { blockerId, blockedId },
    { $setOnInsert: { blockerId, blockedId } },
    { upsert: true }
  );
  const [userA, userB] = sortPair(blockerId, blockedId);
  await Promise.all([
    Friendship.deleteOne({ userA, userB }),
    FriendRequest.deleteMany({
      $or: [
        { requesterId: blockerId, recipientId: blockedId },
        { requesterId: blockedId, recipientId: blockerId },
      ],
    }),
  ]);
}

export async function unblockUser(blockerId, blockedId) {
  await UserBlock.deleteOne({ blockerId, blockedId });
}

export async function getLeaderboard({ category = 'weekly_focus', page = 1, limit = 20 } = {}) {
  const now = new Date();
  const days = category === 'monthly_focus' ? 30 : 7;
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - (days - 1));

  const optedInUsers = await User.find({
    accountStatus: 'active',
    profileVisibility: { $ne: 'private' },
    'preferences.leaderboardOptIn': { $ne: false },
  })
    .select('_id fullName username avatar level')
    .lean();

  const userIds = optedInUsers.map((u) => u._id);
  const userMap = new Map(optedInUsers.map((u) => [u._id.toString(), u]));

  const agg = await StudySession.aggregate([
    {
      $match: {
        userId: { $in: userIds },
        status: 'completed',
        sessionType: { $ne: 'break' },
        startedAt: { $gte: start },
      },
    },
    {
      $group: {
        _id: '$userId',
        seconds: { $sum: '$focusedDurationSeconds' },
        legacyMinutes: { $sum: '$durationMinutes' },
        sessions: { $sum: 1 },
      },
    },
    { $sort: category === 'sessions' ? { sessions: -1 } : { seconds: -1, legacyMinutes: -1 } },
    { $skip: (Math.max(1, Number(page)) - 1) * Math.min(50, Number(limit)) },
    { $limit: Math.min(50, Number(limit)) },
  ]);

  return {
    category,
    entries: agg.map((a, idx) => {
      const u = userMap.get(a._id.toString());
      return {
        rank: idx + 1,
        userId: a._id.toString(),
        fullName: u?.fullName || 'Student',
        username: u?.username || '',
        avatar: u?.avatar || '',
        level: u?.level || 1,
        minutes: a.seconds > 0 ? Math.round(a.seconds / 60) : a.legacyMinutes,
        sessions: a.sessions,
      };
    }),
  };
}

export async function listNotifications(userId, { limit = 30 } = {}) {
  const items = await Notification.find({ userId })
    .sort({ createdAt: -1 })
    .limit(Math.min(100, Number(limit) || 30))
    .lean();

  const unreadCount = await Notification.countDocuments({ userId, read: false });
  return {
    unreadCount,
    notifications: items.map((n) => ({
      id: n._id.toString(),
      type: n.type,
      title: n.title,
      message: n.message,
      read: n.read,
      createdAt: n.createdAt,
    })),
  };
}

export async function markNotificationRead(userId, notificationId) {
  const n = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { read: true } },
    { new: true }
  );
  if (!n) throw new ApiError(404, 'Notification not found');
}

export async function markAllNotificationsRead(userId) {
  await Notification.updateMany({ userId, read: false }, { $set: { read: true } });
}
