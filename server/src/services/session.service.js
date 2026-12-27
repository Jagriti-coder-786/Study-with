import { StudySession } from '../models/StudySession.js';
import { Subject } from '../models/Subject.js';
import { StudyTask } from '../models/StudyTask.js';
import { ApiError } from '../utils/ApiError.js';
import { awardXP, checkAndAwardAchievements } from './gamification.service.js';

const DEFAULT_DURATIONS = {
  pomodoro: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60,
  custom: 25 * 60,
  stopwatch: 0,
};

function formatSession(s) {
  return {
    id: s._id.toString(),
    subjectId: s.subjectId ? s.subjectId.toString() : null,
    taskId: s.taskId ? s.taskId.toString() : null,
    sessionType: s.sessionType,
    timerMode: s.timerMode,
    status: s.status,
    startedAt: s.startedAt,
    resumedAt: s.resumedAt,
    completedAt: s.completedAt,
    plannedDurationSeconds: s.plannedDurationSeconds,
    focusedDurationSeconds: s.focusedDurationSeconds,
    pausedDurationSeconds: s.pausedDurationSeconds,
    notes: s.notes,
    createdAt: s.createdAt,
  };
}

export async function startSession(userId, data) {
  const existingActive = await StudySession.findOne({
    userId,
    status: { $in: ['running', 'paused'] },
  });
  if (existingActive) {
    throw new ApiError(409, 'You already have an active focus session');
  }

  if (data.subjectId) {
    const subject = await Subject.findOne({ _id: data.subjectId, userId });
    if (!subject) throw new ApiError(404, 'Subject not found');
  }
  if (data.taskId) {
    const task = await StudyTask.findOne({ _id: data.taskId, userId });
    if (!task) throw new ApiError(404, 'Task not found');
  }

  const isBreak = data.timerMode === 'short_break' || data.timerMode === 'long_break';
  const plannedDurationSeconds =
    data.plannedDurationSeconds !== undefined
      ? data.plannedDurationSeconds
      : DEFAULT_DURATIONS[data.timerMode];

  const now = new Date();
  const session = await StudySession.create({
    userId,
    subjectId: data.subjectId || null,
    taskId: data.taskId || null,
    sessionType: isBreak ? 'break' : 'focus',
    timerMode: data.timerMode,
    status: 'running',
    startedAt: now,
    resumedAt: now,
    startTime: now,
    plannedDurationSeconds,
    notes: data.notes || '',
  });

  return formatSession(session);
}

export async function pauseSession(userId, sessionId) {
  const session = await StudySession.findOne({ _id: sessionId, userId });
  if (!session) throw new ApiError(404, 'Session not found');
  if (session.status !== 'running') {
    throw new ApiError(400, `Cannot pause a session in "${session.status}" state`);
  }

  const now = new Date();
  session.status = 'paused';
  session.pauseHistory.push({ pausedAt: now, resumedAt: null });
  await session.save();
  return formatSession(session);
}

export async function resumeSession(userId, sessionId) {
  const session = await StudySession.findOne({ _id: sessionId, userId });
  if (!session) throw new ApiError(404, 'Session not found');
  if (session.status !== 'paused') {
    throw new ApiError(400, `Cannot resume a session in "${session.status}" state`);
  }

  const now = new Date();
  const lastPause = session.pauseHistory[session.pauseHistory.length - 1];
  if (lastPause && !lastPause.resumedAt) {
    lastPause.resumedAt = now;
    const pausedSec = Math.max(0, Math.floor((now - lastPause.pausedAt) / 1000));
    session.pausedDurationSeconds += pausedSec;
  }

  session.status = 'running';
  session.resumedAt = now;
  await session.save();
  return formatSession(session);
}

export async function completeSession(userId, sessionId, { notes } = {}) {
  const session = await StudySession.findOne({ _id: sessionId, userId });
  if (!session) throw new ApiError(404, 'Session not found');

  // Idempotent completion
  if (session.status === 'completed') {
    return formatSession(session);
  }

  if (session.status !== 'running' && session.status !== 'paused') {
    throw new ApiError(400, `Cannot complete a session in "${session.status}" state`);
  }

  const now = new Date();
  if (session.status === 'paused') {
    const lastPause = session.pauseHistory[session.pauseHistory.length - 1];
    if (lastPause && !lastPause.resumedAt) {
      lastPause.resumedAt = now;
      session.pausedDurationSeconds += Math.max(0, Math.floor((now - lastPause.pausedAt) / 1000));
    }
  }

  const totalElapsedSec = Math.max(0, Math.floor((now - session.startedAt) / 1000));
  const focusedSec = Math.max(0, totalElapsedSec - session.pausedDurationSeconds);

  session.status = 'completed';
  session.completedAt = now;
  session.endTime = now;
  session.focusedDurationSeconds = focusedSec;
  session.durationMinutes = session.sessionType === 'break' ? 0 : Math.round(focusedSec / 60);
  if (notes !== undefined) session.notes = notes;

  await session.save();

  if (session.sessionType !== 'break') {
    const xpAmount = Math.max(5, Math.round(focusedSec / 60) * 2);
    await awardXP(
      userId,
      xpAmount,
      `Completed ${session.timerMode} focus session`,
      'session',
      session._id.toString(),
      `session:${session._id.toString()}`
    );
    await checkAndAwardAchievements(userId);
  }

  return formatSession(session);
}

export async function cancelSession(userId, sessionId) {
  const session = await StudySession.findOne({ _id: sessionId, userId });
  if (!session) throw new ApiError(404, 'Session not found');
  if (session.status !== 'running' && session.status !== 'paused') {
    throw new ApiError(400, `Cannot cancel a session in "${session.status}" state`);
  }

  session.status = 'cancelled';
  session.completedAt = new Date();
  session.endTime = session.completedAt;
  await session.save();

  if (session.sessionType !== 'break') {
    const xpAmount = Math.max(5, Math.round(focusedSec / 60) * 2);
    await awardXP(
      userId,
      xpAmount,
      `Completed ${session.timerMode} focus session`,
      'session',
      session._id.toString(),
      `session:${session._id.toString()}`
    );
    await checkAndAwardAchievements(userId);
  }

  return formatSession(session);
}

export async function getActiveSession(userId) {
  const session = await StudySession.findOne({
    userId,
    status: { $in: ['running', 'paused'] },
  }).lean();
  return session ? formatSession(session) : null;
}

export async function getSessionHistory(userId, { limit = 20 } = {}) {
  const sessions = await StudySession.find({
    userId,
    status: { $in: ['completed', 'cancelled'] },
  })
    .sort({ startedAt: -1 })
    .limit(Math.min(100, Number(limit) || 20))
    .lean();

  return sessions.map(formatSession);
}

export async function getSessionById(userId, sessionId) {
  const session = await StudySession.findOne({ _id: sessionId, userId }).lean();
  if (!session) throw new ApiError(404, 'Session not found');
  return formatSession(session);
}
