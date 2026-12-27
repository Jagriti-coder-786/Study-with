import mongoose from 'mongoose';
import { StudyGoal } from '../models/StudyGoal.js';
import { StudySession } from '../models/StudySession.js';
import { ApiError } from '../utils/ApiError.js';

export function getPeriodKey(goalType = 'daily', date = new Date(), timezone = 'UTC') {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const localDateStr = formatter.format(date); // YYYY-MM-DD

  if (goalType === 'daily' || goalType === 'subject') {
    return localDateStr;
  }

  // ISO week key for weekly goals
  const [y, m, d] = localDateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  const dayNum = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utcDate - yearStart) / 86400000 + 1) / 7);
  return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export async function listGoals(userId) {
  const goals = await StudyGoal.find({ userId }).sort({ createdAt: -1 }).limit(30).lean();
  return goals.map((g) => ({
    id: g._id.toString(),
    goalType: g.goalType || 'daily',
    subjectId: g.subjectId ? g.subjectId.toString() : null,
    periodKey: g.periodKey,
    timezone: g.timezone || 'UTC',
    dailyTargetMinutes: g.dailyTargetMinutes,
    targetDate: g.targetDate,
    createdAt: g.createdAt,
  }));
}

export async function createGoal(
  userId,
  { goalType = 'daily', subjectId = null, timezone = 'UTC', dailyTargetMinutes, targetDate }
) {
  const refDate = targetDate ? new Date(targetDate) : new Date();
  const periodKey = getPeriodKey(goalType, refDate, timezone);

  const existing = await StudyGoal.findOne({
    userId,
    goalType,
    periodKey,
    subjectId: subjectId || null,
  });
  if (existing) {
    throw new ApiError(409, `A ${goalType} goal for period ${periodKey} already exists`);
  }

  const goal = await StudyGoal.create({
    userId,
    goalType,
    subjectId: subjectId || null,
    periodKey,
    timezone,
    dailyTargetMinutes,
    targetDate: refDate,
  });

  return {
    id: goal._id.toString(),
    goalType: goal.goalType,
    subjectId: goal.subjectId ? goal.subjectId.toString() : null,
    periodKey: goal.periodKey,
    timezone: goal.timezone,
    dailyTargetMinutes: goal.dailyTargetMinutes,
    targetDate: goal.targetDate,
    createdAt: goal.createdAt,
  };
}

export async function updateGoal(userId, goalId, { dailyTargetMinutes }) {
  const goal = await StudyGoal.findOneAndUpdate(
    { _id: goalId, userId },
    { $set: { dailyTargetMinutes } },
    { new: true, runValidators: true }
  );
  if (!goal) throw new ApiError(404, 'Study goal not found');
  return {
    id: goal._id.toString(),
    goalType: goal.goalType || 'daily',
    subjectId: goal.subjectId ? goal.subjectId.toString() : null,
    periodKey: goal.periodKey,
    timezone: goal.timezone || 'UTC',
    dailyTargetMinutes: goal.dailyTargetMinutes,
    targetDate: goal.targetDate,
    createdAt: goal.createdAt,
  };
}

export async function getGoalsProgress(userId, timezone = 'UTC') {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const dailyKey = getPeriodKey('daily', now, timezone);
  const weeklyKey = getPeriodKey('weekly', now, timezone);

  const [dailyGoal, weeklyGoal] = await Promise.all([
    StudyGoal.findOne({ userId: uid, goalType: 'daily', periodKey: dailyKey }).lean(),
    StudyGoal.findOne({ userId: uid, goalType: 'weekly', periodKey: weeklyKey }).lean(),
  ]);

  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const weekStart = new Date(todayStart);
  weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));

  const [dailyAgg, weeklyAgg] = await Promise.all([
    StudySession.aggregate([
      {
        $match: {
          userId: uid,
          status: 'completed',
          sessionType: { $ne: 'break' },
          startedAt: { $gte: todayStart },
        },
      },
      {
        $group: {
          _id: null,
          seconds: { $sum: '$focusedDurationSeconds' },
          legacyMinutes: { $sum: '$durationMinutes' },
        },
      },
    ]),
    StudySession.aggregate([
      {
        $match: {
          userId: uid,
          status: 'completed',
          sessionType: { $ne: 'break' },
          startedAt: { $gte: weekStart },
        },
      },
      {
        $group: {
          _id: null,
          seconds: { $sum: '$focusedDurationSeconds' },
          legacyMinutes: { $sum: '$durationMinutes' },
        },
      },
    ]),
  ]);

  const dailyActual =
    dailyAgg[0]?.seconds > 0
      ? Math.round(dailyAgg[0].seconds / 60)
      : dailyAgg[0]?.legacyMinutes || 0;
  const weeklyActual =
    weeklyAgg[0]?.seconds > 0
      ? Math.round(weeklyAgg[0].seconds / 60)
      : weeklyAgg[0]?.legacyMinutes || 0;

  const dailyTarget = dailyGoal?.dailyTargetMinutes || 120;
  const weeklyTarget = weeklyGoal?.dailyTargetMinutes || 600;

  return {
    daily: {
      id: dailyGoal?._id?.toString() || null,
      periodKey: dailyKey,
      targetMinutes: dailyTarget,
      actualMinutes: dailyActual,
      remainingMinutes: Math.max(0, dailyTarget - dailyActual),
      progressPercent: Math.min(100, Math.round((dailyActual / dailyTarget) * 100)),
      completed: dailyActual >= dailyTarget,
    },
    weekly: {
      id: weeklyGoal?._id?.toString() || null,
      periodKey: weeklyKey,
      targetMinutes: weeklyTarget,
      actualMinutes: weeklyActual,
      remainingMinutes: Math.max(0, weeklyTarget - weeklyActual),
      progressPercent: Math.min(100, Math.round((weeklyActual / weeklyTarget) * 100)),
      completed: weeklyActual >= weeklyTarget,
    },
  };
}
