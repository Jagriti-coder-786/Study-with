import mongoose from 'mongoose';
import { StudySession } from '../models/StudySession.js';
import { StudyGoal } from '../models/StudyGoal.js';

function startOfUtcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export async function getDashboardOverview(userId) {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const todayStart = startOfUtcDay(now);

  const [todayAgg, totalAgg, latestGoal, recentDatesAgg] = await Promise.all([
    StudySession.aggregate([
      { $match: { userId: uid, status: 'completed', startTime: { $gte: todayStart } } },
      { $group: { _id: null, minutes: { $sum: '$durationMinutes' } } },
    ]),
    StudySession.aggregate([
      { $match: { userId: uid, status: 'completed' } },
      { $group: { _id: null, count: { $sum: 1 }, minutes: { $sum: '$durationMinutes' } } },
    ]),
    StudyGoal.findOne({ userId: uid }).sort({ createdAt: -1 }),
    StudySession.aggregate([
      { $match: { userId: uid, status: 'completed' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$startTime', timezone: 'UTC' } },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 60 },
    ]),
  ]);

  const todayMinutes = todayAgg[0]?.minutes || 0;
  const completedSessions = totalAgg[0]?.count || 0;
  const totalMinutes = totalAgg[0]?.minutes || 0;
  const dailyTargetMinutes = latestGoal?.dailyTargetMinutes || 120;
  const goalProgressPercent = Math.min(
    100,
    Math.round((todayMinutes / dailyTargetMinutes) * 100)
  );

  // Compute current streak in UTC days
  const dateSet = new Set(recentDatesAgg.map((d) => d._id));
  let currentStreak = 0;
  const cursor = new Date(todayStart);
  const todayKey = cursor.toISOString().slice(0, 10);
  if (!dateSet.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (dateSet.has(cursor.toISOString().slice(0, 10))) {
    currentStreak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return {
    todayMinutes,
    todayHours: Number((todayMinutes / 60).toFixed(2)),
    totalMinutes,
    completedSessions,
    currentStreak,
    dailyGoal: {
      id: latestGoal?._id?.toString() || null,
      dailyTargetMinutes,
      progressPercent: goalProgressPercent,
      achieved: todayMinutes >= dailyTargetMinutes,
    },
  };
}

export async function getWeeklyStudy(userId) {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const todayStart = startOfUtcDay(now);
  const weekStart = new Date(todayStart);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);

  const agg = await StudySession.aggregate([
    { $match: { userId: uid, status: 'completed', startTime: { $gte: weekStart } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$startTime', timezone: 'UTC' } },
        minutes: { $sum: '$durationMinutes' },
      },
    },
  ]);

  const byDate = new Map(agg.map((item) => [item._id, item.minutes]));
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setUTCDate(weekStart.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const minutes = byDate.get(key) || 0;
    days.push({
      date: key,
      label: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      minutes,
      hours: Number((minutes / 60).toFixed(2)),
    });
  }

  return { days };
}

export async function getRecentActivity(userId) {
  const sessions = await StudySession.find({ userId })
    .sort({ startTime: -1 })
    .limit(10)
    .lean();

  return {
    activities: sessions.map((s) => ({
      id: s._id.toString(),
      sessionType: s.sessionType,
      durationMinutes: s.durationMinutes,
      status: s.status,
      startTime: s.startTime,
      endTime: s.endTime,
    })),
  };
}
