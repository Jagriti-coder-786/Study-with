import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getAnalyticsOverview,
  getFocusAnalytics,
  getSubjectAnalytics,
  getHeatmapAnalytics,
  getStreakAnalytics,
} from '../services/analytics.service.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const data = await getAnalyticsOverview(req.user._id, req.query);
    res.status(200).json({ success: true, data });
  })
);

router.get(
  '/focus',
  asyncHandler(async (req, res) => {
    const data = await getFocusAnalytics(req.user._id, req.query);
    res.status(200).json({ success: true, data });
  })
);

router.get(
  '/subjects',
  asyncHandler(async (req, res) => {
    const data = await getSubjectAnalytics(req.user._id, req.query);
    res.status(200).json({ success: true, data });
  })
);

router.get(
  '/heatmap',
  asyncHandler(async (req, res) => {
    const data = await getHeatmapAnalytics(req.user._id);
    res.status(200).json({ success: true, data });
  })
);

router.get(
  '/streaks',
  asyncHandler(async (req, res) => {
    const data = await getStreakAnalytics(req.user._id);
    res.status(200).json({ success: true, data });
  })
);

export default router;
