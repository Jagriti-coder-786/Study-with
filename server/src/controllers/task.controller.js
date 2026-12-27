import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listTasks,
  createTask,
  getTaskById,
  updateTask,
  toggleTaskComplete,
  deleteTask,
} from '../services/task.service.js';

export const getTasks = asyncHandler(async (req, res) => {
  const tasks = await listTasks(req.user._id, req.query);
  res.status(200).json({ success: true, data: { tasks } });
});

export const postTask = asyncHandler(async (req, res) => {
  const task = await createTask(req.user._id, req.body);
  res.status(201).json({ success: true, data: { task } });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await getTaskById(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { task } });
});

export const patchTask = asyncHandler(async (req, res) => {
  const task = await updateTask(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { task } });
});

export const completeTask = asyncHandler(async (req, res) => {
  const task = await toggleTaskComplete(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { task } });
});

export const removeTask = asyncHandler(async (req, res) => {
  await deleteTask(req.user._id, req.params.id);
  res.status(200).json({ success: true, message: 'Task deleted' });
});
