import mongoose from 'mongoose';
import { Subject } from '../models/Subject.js';
import { StudyTask } from '../models/StudyTask.js';
import { StudySession } from '../models/StudySession.js';
import { ApiError } from '../utils/ApiError.js';

export async function listSubjects(userId, { search = '', archived = 'false' } = {}) {
  const query = { userId };
  if (archived !== 'all') {
    query.archived = archived === 'true';
  }
  if (search.trim()) {
    query.name = { $regex: search.trim(), $options: 'i' };
  }

  const subjects = await Subject.find(query).sort({ createdAt: -1 }).lean();
  const subjectIds = subjects.map((s) => s._id);

  const sessionAgg = await StudySession.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        subjectId: { $in: subjectIds },
        status: 'completed',
        sessionType: { $ne: 'break' },
      },
    },
    {
      $group: {
        _id: '$subjectId',
        totalSeconds: { $sum: '$focusedDurationSeconds' },
        legacyMinutes: { $sum: '$durationMinutes' },
      },
    },
  ]);

  const statsMap = new Map(
    sessionAgg.map((a) => [
      a._id.toString(),
      a.totalSeconds > 0 ? Math.round(a.totalSeconds / 60) : a.legacyMinutes,
    ])
  );

  return subjects.map((s) => ({
    id: s._id.toString(),
    name: s.name,
    description: s.description,
    color: s.color,
    targetMinutes: s.targetMinutes,
    archived: s.archived,
    completedMinutes: statsMap.get(s._id.toString()) || 0,
    createdAt: s.createdAt,
  }));
}

export async function createSubject(userId, data) {
  const nameNormalized = data.name.trim().toLowerCase();
  const existing = await Subject.findOne({ userId, nameNormalized });
  if (existing) {
    throw new ApiError(409, 'A subject with this name already exists');
  }

  const subject = await Subject.create({
    userId,
    name: data.name.trim(),
    nameNormalized,
    description: data.description || '',
    color: data.color || '#538262',
    targetMinutes: data.targetMinutes || 0,
  });

  return {
    id: subject._id.toString(),
    name: subject.name,
    description: subject.description,
    color: subject.color,
    targetMinutes: subject.targetMinutes,
    archived: subject.archived,
    completedMinutes: 0,
    createdAt: subject.createdAt,
  };
}

export async function getSubjectById(userId, subjectId) {
  const subject = await Subject.findOne({ _id: subjectId, userId }).lean();
  if (!subject) throw new ApiError(404, 'Subject not found');

  const [tasks, sessions] = await Promise.all([
    StudyTask.find({ userId, subjectId }).sort({ createdAt: -1 }).limit(50).lean(),
    StudySession.find({ userId, subjectId, status: 'completed' })
      .sort({ startedAt: -1 })
      .limit(50)
      .lean(),
  ]);

  const completedMinutes = sessions.reduce(
    (sum, s) =>
      sum + (s.focusedDurationSeconds > 0 ? Math.round(s.focusedDurationSeconds / 60) : s.durationMinutes || 0),
    0
  );

  return {
    id: subject._id.toString(),
    name: subject.name,
    description: subject.description,
    color: subject.color,
    targetMinutes: subject.targetMinutes,
    archived: subject.archived,
    completedMinutes,
    tasks: tasks.map((t) => ({
      id: t._id.toString(),
      title: t.title,
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate,
    })),
    sessions: sessions.map((s) => ({
      id: s._id.toString(),
      timerMode: s.timerMode,
      durationMinutes:
        s.focusedDurationSeconds > 0 ? Math.round(s.focusedDurationSeconds / 60) : s.durationMinutes,
      startedAt: s.startedAt,
    })),
  };
}

export async function updateSubject(userId, subjectId, data) {
  const updates = {};
  if (data.name !== undefined) {
    const nameNormalized = data.name.trim().toLowerCase();
    const conflict = await Subject.findOne({
      userId,
      nameNormalized,
      _id: { $ne: subjectId },
    });
    if (conflict) {
      throw new ApiError(409, 'Another subject with this name already exists');
    }
    updates.name = data.name.trim();
    updates.nameNormalized = nameNormalized;
  }
  if (data.description !== undefined) updates.description = data.description;
  if (data.color !== undefined) updates.color = data.color;
  if (data.targetMinutes !== undefined) updates.targetMinutes = data.targetMinutes;
  if (data.archived !== undefined) updates.archived = data.archived;

  const subject = await Subject.findOneAndUpdate(
    { _id: subjectId, userId },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!subject) throw new ApiError(404, 'Subject not found');

  return {
    id: subject._id.toString(),
    name: subject.name,
    description: subject.description,
    color: subject.color,
    targetMinutes: subject.targetMinutes,
    archived: subject.archived,
    createdAt: subject.createdAt,
  };
}

export async function deleteSubject(userId, subjectId, { force = false } = {}) {
  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) throw new ApiError(404, 'Subject not found');

  const [taskCount, sessionCount] = await Promise.all([
    StudyTask.countDocuments({ userId, subjectId }),
    StudySession.countDocuments({ userId, subjectId }),
  ]);

  if ((taskCount > 0 || sessionCount > 0) && !force) {
    throw new ApiError(
      409,
      'Subject has associated tasks or study sessions. Reassign or pass force=true to unlink and delete.'
    );
  }

  if (force) {
    await Promise.all([
      StudyTask.updateMany({ userId, subjectId }, { $set: { subjectId: null } }),
      StudySession.updateMany({ userId, subjectId }, { $set: { subjectId: null } }),
    ]);
  }

  await Subject.deleteOne({ _id: subjectId, userId });
}
