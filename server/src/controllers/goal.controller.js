import { asyncHandler } from '../utils/asyncHandler.js';
import { listGoals, createGoal, updateGoal, getGoalsProgress } from '../services/goal.service.js';

export const getGoals = asyncHandler(async (req, res) => {
  const goals = await listGoals(req.user._id);
  res.status(200).json({ success: true, data: { goals } });
});

export const postGoal = asyncHandler(async (req, res) => {
  const goal = await createGoal(req.user._id, req.body);
  res.status(201).json({ success: true, data: { goal } });
});

export const patchGoal = asyncHandler(async (req, res) => {
  const goal = await updateGoal(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { goal } });
});

export const goalsProgress = asyncHandler(async (req, res) => {
  const timezone = req.query.timezone || 'UTC';
  const progress = await getGoalsProgress(req.user._id, timezone);
  res.status(200).json({ success: true, data: progress });
});
