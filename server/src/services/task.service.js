import { StudyTask } from '../models/StudyTask.js';
import { Subject } from '../models/Subject.js';
import { ApiError } from '../utils/ApiError.js';
import { awardXP } from './gamification.service.js';

function formatTask(t) {
  return {
    id: t._id.toString(),
    subjectId: t.subjectId ? t.subjectId.toString() : null,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    dueDate: t.dueDate,
    estimatedMinutes: t.estimatedMinutes,
    completedAt: t.completedAt,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

export async function listTasks(
  userId,
  { status, subjectId, priority, search, bucket, sortBy = 'dueDate' } = {}
) {
  const query = { userId };
  if (status && ['pending', 'completed'].includes(status)) query.status = status;
  if (subjectId) query.subjectId = subjectId;
  if (priority && ['low', 'medium', 'high'].includes(priority)) query.priority = priority;
  if (search?.trim()) {
    query.title = { $regex: search.trim(), $options: 'i' };
  }

  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const endOfToday = new Date(startOfToday);
  endOfToday.setUTCDate(endOfToday.getUTCDate() + 1);

  if (bucket === 'overdue') {
    query.status = 'pending';
    query.dueDate = { $lt: startOfToday };
  } else if (bucket === 'today') {
    query.status = 'pending';
    query.dueDate = { $gte: startOfToday, $lt: endOfToday };
  } else if (bucket === 'upcoming') {
    query.status = 'pending';
    query.dueDate = { $gte: endOfToday };
  } else if (bucket === 'completed') {
    query.status = 'completed';
  }

  const sort = sortBy === 'createdAt' ? { createdAt: -1 } : { dueDate: 1, createdAt: -1 };
  const tasks = await StudyTask.find(query).sort(sort).limit(200).lean();
  return tasks.map(formatTask);
}

export async function createTask(userId, data) {
  if (data.subjectId) {
    const subject = await Subject.findOne({ _id: data.subjectId, userId });
    if (!subject) throw new ApiError(404, 'Assigned subject not found');
  }

  const task = await StudyTask.create({
    userId,
    subjectId: data.subjectId || null,
    title: data.title,
    description: data.description || '',
    priority: data.priority || 'medium',
    dueDate: data.dueDate ? new Date(data.dueDate) : null,
    estimatedMinutes: data.estimatedMinutes || 30,
  });

  return formatTask(task);
}

export async function getTaskById(userId, taskId) {
  const task = await StudyTask.findOne({ _id: taskId, userId }).lean();
  if (!task) throw new ApiError(404, 'Task not found');
  return formatTask(task);
}

export async function updateTask(userId, taskId, data) {
  if (data.subjectId) {
    const subject = await Subject.findOne({ _id: data.subjectId, userId });
    if (!subject) throw new ApiError(404, 'Assigned subject not found');
  }

  const updates = {};
  if (data.title !== undefined) updates.title = data.title;
  if (data.description !== undefined) updates.description = data.description;
  if (data.subjectId !== undefined) updates.subjectId = data.subjectId || null;
  if (data.priority !== undefined) updates.priority = data.priority;
  if (data.dueDate !== undefined) updates.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  if (data.estimatedMinutes !== undefined) updates.estimatedMinutes = data.estimatedMinutes;
  if (data.status !== undefined) {
    updates.status = data.status;
    updates.completedAt = data.status === 'completed' ? new Date() : null;
  }

  const task = await StudyTask.findOneAndUpdate(
    { _id: taskId, userId },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!task) throw new ApiError(404, 'Task not found');
  return formatTask(task);
}

export async function toggleTaskComplete(userId, taskId) {
  const task = await StudyTask.findOne({ _id: taskId, userId });
  if (!task) throw new ApiError(404, 'Task not found');

  const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
  task.status = nextStatus;
  task.completedAt = nextStatus === 'completed' ? new Date() : null;
  await task.save();
  if (nextStatus === 'completed') {
    await awardXP(
      userId,
      10,
      `Completed task: ${task.title}`,
      'task',
      task._id.toString(),
      `task:${task._id.toString()}`
    );
  }
  return formatTask(task);
}

export async function deleteTask(userId, taskId) {
  const result = await StudyTask.deleteOne({ _id: taskId, userId });
  if (result.deletedCount === 0) throw new ApiError(404, 'Task not found');
}
