import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getDashboardOverview,
  getWeeklyStudy,
  getRecentActivity,
} from '../services/dashboard.service.js';

export const overview = asyncHandler(async (req, res) => {
  const data = await getDashboardOverview(req.user._id);
  res.status(200).json({ success: true, data });
});

export const weekly = asyncHandler(async (req, res) => {
  const data = await getWeeklyStudy(req.user._id);
  res.status(200).json({ success: true, data });
});

export const recentActivity = asyncHandler(async (req, res) => {
  const data = await getRecentActivity(req.user._id);
  res.status(200).json({ success: true, data });
});
