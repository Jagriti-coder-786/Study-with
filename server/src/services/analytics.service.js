import mongoose from 'mongoose';
import { StudySession } from '../models/StudySession.js';
import { StudyTask } from '../models/StudyTask.js';
import { Subject } from '../models/Subject.js';

function getStartDate(range = '7d') {
  const now = new Date();
  const days = range === '30d' ? 30 : range === '90d' ? 90 : range === 'today' ? 1 : 7;
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d;
}

export async function getAnalyticsOverview(userId, { range = '7d' } = {}) {
  const uid = new mongoose.Types.ObjectId(userId);
  const start = getStartDate(range);

  const [sessionAgg, completedTasks, streakData] = await Promise.all([
    StudySession.aggregate([
      {
        $match: {
          userId: uid,
          status: 'completed',
          sessionType: { $ne: 'break' },
          startedAt: { $gte: start },
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          seconds: { $sum: '$focusedDurationSeconds' },
          legacyMinutes: { $sum: '$durationMinutes' },
        },
      },
    ]),
    StudyTask.countDocuments({ userId: uid, status: 'completed', completedAt: { $gte: start } }),
    getStreakAnalytics(userId),
  ]);

  const totalMinutes =
    sessionAgg[0]?.seconds > 0
      ? Math.round(sessionAgg[0].seconds / 60)
      : sessionAgg[0]?.legacyMinutes || 0;
  const totalSessions = sessionAgg[0]?.count || 0;
  const days = range === '30d' ? 30 : range === '90d' ? 90 : range === 'today' ? 1 : 7;

  return {
    range,
    totalHours: Number((totalMinutes / 60).toFixed(2)),
    totalMinutes,
    totalSessions,
    averageDailyMinutes: Math.round(totalMinutes / days),
    completedTasks,
    currentStreak: streakData.currentStreak,
    longestStreak: streakData.longestStreak,
  };
}

export async function getFocusAnalytics(userId, { range = '7d' } = {}) {
  const uid = new mongoose.Types.ObjectId(userId);
  const start = getStartDate(range);

  const agg = await StudySession.aggregate([
    {
      $match: {
        userId: uid,
        status: 'completed',
        sessionType: { $ne: 'break' },
        startedAt: { $gte: start },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$startedAt', timezone: 'UTC' } },
        seconds: { $sum: '$focusedDurationSeconds' },
        legacyMinutes: { $sum: '$durationMinutes' },
        sessions: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return {
    days: agg.map((d) => ({
      date: d._id,
      minutes: d.seconds > 0 ? Math.round(d.seconds / 60) : d.legacyMinutes,
      sessions: d.sessions,
    })),
  };
}

export async function getSubjectAnalytics(userId, { range = '30d' } = {}) {
  const uid = new mongoose.Types.ObjectId(userId);
  const start = getStartDate(range);

  const [agg, subjects] = await Promise.all([
    StudySession.aggregate([
      {
        $match: {
          userId: uid,
          status: 'completed',
          sessionType: { $ne: 'break' },
          startedAt: { $gte: start },
        },
      },
      {
        $group: {
          _id: '$subjectId',
          seconds: { $sum: '$focusedDurationSeconds' },
          legacyMinutes: { $sum: '$durationMinutes' },
        },
      },
    ]),
    Subject.find({ userId: uid }).lean(),
  ]);

  const subjectMap = new Map(subjects.map((s) => [s._id.toString(), s]));
  return {
    subjects: agg.map((a) => {
      const sub = a._id ? subjectMap.get(a._id.toString()) : null;
      return {
        subjectId: a._id ? a._id.toString() : null,
        name: sub?.name || 'Unassigned',
        color: sub?.color || '#9CA6A0',
        minutes: a.seconds > 0 ? Math.round(a.seconds / 60) : a.legacyMinutes,
      };
    }),
  };
}

export async function getHeatmapAnalytics(userId) {
  return getFocusAnalytics(userId, { range: '90d' });
}

export async function getStreakAnalytics(userId) {
  const uid = new mongoose.Types.ObjectId(userId);
  const agg = await StudySession.aggregate([
    {
      $match: {
        userId: uid,
        status: 'completed',
        sessionType: { $ne: 'break' },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$startedAt', timezone: 'UTC' } },
      },
    },
    { $sort: { _id: -1 } },
  ]);

  const dates = agg.map((d) => d._id);
  const dateSet = new Set(dates);

  const now = new Date();
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (!dateSet.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let currentStreak = 0;
  while (dateSet.has(cursor.toISOString().slice(0, 10))) {
    currentStreak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  // Longest streak
  let longestStreak = 0;
  let run = 0;
  let prev = null;
  for (const dStr of [...dates].reverse()) {
    const d = new Date(`${dStr}T00:00:00Z`);
    if (prev && (d - prev) / 86400000 === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  return { currentStreak, longestStreak, activeDates: dates };
}
