import { User } from '../models/User.js';
import { XPTransaction } from '../models/XPTransaction.js';
import { UserAchievement } from '../models/UserAchievement.js';
import { StudySession } from '../models/StudySession.js';
import { RoomMember } from '../models/RoomMember.js';
import { Notification } from '../models/Notification.js';

export const ACHIEVEMENTS = [
  {
    code: 'FIRST_FOCUS',
    title: 'First Focus Session',
    description: 'Complete your first focus session.',
    category: 'focus',
    xpReward: 50,
    target: 1,
  },
  {
    code: 'TEN_SESSIONS',
    title: 'Focus Habit',
    description: 'Complete 10 focus sessions.',
    category: 'focus',
    xpReward: 150,
    target: 10,
  },
  {
    code: 'FIFTY_SESSIONS',
    title: 'Deep Work Practitioner',
    description: 'Complete 50 focus sessions.',
    category: 'focus',
    xpReward: 400,
    target: 50,
  },
  {
    code: 'STREAK_3',
    title: '3-Day Streak',
    description: 'Study for 3 consecutive days.',
    category: 'consistency',
    xpReward: 100,
    target: 3,
  },
  {
    code: 'STREAK_7',
    title: '7-Day Streak',
    description: 'Study for 7 consecutive days.',
    category: 'consistency',
    xpReward: 250,
    target: 7,
  },
  {
    code: 'FIRST_ROOM',
    title: 'Study Together',
    description: 'Join or create your first virtual study room.',
    category: 'social',
    xpReward: 50,
    target: 1,
  },
];

export function calculateLevel(xp) {
  return Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
}

export function xpForLevel(level) {
  if (level <= 1) return 0;
  return (level - 1) * (level - 1) * 100;
}

export async function awardXP(userId, amount, reason, sourceType, sourceId, idempotencyKey) {
  if (!amount || amount <= 0) return null;

  try {
    const tx = await XPTransaction.create({
      userId,
      amount,
      reason,
      sourceType,
      sourceId: String(sourceId || ''),
      idempotencyKey,
    });

    const user = await User.findByIdAndUpdate(
      userId,
      { $inc: { xp: amount } },
      { new: true }
    );
    if (user) {
      const nextLevel = calculateLevel(user.xp);
      if (nextLevel !== user.level) {
        user.level = nextLevel;
        await user.save();
      }
    }
    return tx;
  } catch (err) {
    if (err.code === 11000) {
      return null; // Idempotent: already awarded
    }
    throw err;
  }
}

export async function checkAndAwardAchievements(userId) {
  const [sessionCount, roomCount, existing] = await Promise.all([
    StudySession.countDocuments({
      userId,
      status: 'completed',
      sessionType: { $ne: 'break' },
    }),
    RoomMember.countDocuments({ userId }),
    UserAchievement.find({ userId }).lean(),
  ]);

  const unlockedSet = new Set(existing.map((a) => a.achievementCode));
  const toUnlock = [];

  if (sessionCount >= 1 && !unlockedSet.has('FIRST_FOCUS')) toUnlock.push('FIRST_FOCUS');
  if (sessionCount >= 10 && !unlockedSet.has('TEN_SESSIONS')) toUnlock.push('TEN_SESSIONS');
  if (sessionCount >= 50 && !unlockedSet.has('FIFTY_SESSIONS')) toUnlock.push('FIFTY_SESSIONS');
  if (roomCount >= 1 && !unlockedSet.has('FIRST_ROOM')) toUnlock.push('FIRST_ROOM');

  for (const code of toUnlock) {
    const def = ACHIEVEMENTS.find((a) => a.code === code);
    if (!def) continue;
    try {
      await UserAchievement.create({ userId, achievementCode: code });
      await awardXP(
        userId,
        def.xpReward,
        `Achievement unlocked: ${def.title}`,
        'achievement',
        code,
        `ach:${userId}:${code}`
      );
      await Notification.create({
        userId,
        type: 'achievement',
        title: 'Achievement Unlocked!',
        message: `You unlocked "${def.title}" (+${def.xpReward} XP)`,
        metadata: { achievementCode: code },
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
}

export async function getXPSummary(userId) {
  const user = await User.findById(userId).select('xp level').lean();
  const xp = user?.xp || 0;
  const level = calculateLevel(xp);
  const currentFloor = xpForLevel(level);
  const nextFloor = xpForLevel(level + 1);

  return {
    xp,
    level,
    currentLevelXp: currentFloor,
    nextLevelXp: nextFloor,
    progressPercent: Math.min(
      100,
      Math.round(((xp - currentFloor) / Math.max(1, nextFloor - currentFloor)) * 100)
    ),
  };
}

export async function getXPHistory(userId) {
  const txs = await XPTransaction.find({ userId }).sort({ createdAt: -1 }).limit(30).lean();
  return txs.map((t) => ({
    id: t._id.toString(),
    amount: t.amount,
    reason: t.reason,
    sourceType: t.sourceType,
    createdAt: t.createdAt,
  }));
}

export async function getUserAchievements(userId) {
  const unlocked = await UserAchievement.find({ userId }).lean();
  const unlockedMap = new Map(unlocked.map((u) => [u.achievementCode, u.unlockedAt]));

  return ACHIEVEMENTS.map((def) => ({
    ...def,
    unlocked: unlockedMap.has(def.code),
    unlockedAt: unlockedMap.get(def.code) || null,
  }));
}
