import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ACHIEVEMENTS,
  getUserAchievements,
  getXPSummary,
  getXPHistory,
} from '../services/gamification.service.js';
import {
  getLeaderboard,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../services/social.service.js';

const router = Router();
router.use(requireAuth);

router.get('/achievements', (req, res) => {
  res.status(200).json({ success: true, data: { achievements: ACHIEVEMENTS } });
});

router.get(
  '/achievements/me',
  asyncHandler(async (req, res) => {
    const achievements = await getUserAchievements(req.user._id);
    res.status(200).json({ success: true, data: { achievements } });
  })
);

router.get(
  '/xp/summary',
  asyncHandler(async (req, res) => {
    const summary = await getXPSummary(req.user._id);
    res.status(200).json({ success: true, data: summary });
  })
);

router.get(
  '/xp/history',
  asyncHandler(async (req, res) => {
    const history = await getXPHistory(req.user._id);
    res.status(200).json({ success: true, data: { history } });
  })
);

router.get(
  '/leaderboard',
  asyncHandler(async (req, res) => {
    const data = await getLeaderboard(req.query);
    res.status(200).json({ success: true, data });
  })
);

router.get(
  '/notifications',
  asyncHandler(async (req, res) => {
    const data = await listNotifications(req.user._id, req.query);
    res.status(200).json({ success: true, data });
  })
);

router.patch(
  '/notifications/read-all',
  asyncHandler(async (req, res) => {
    await markAllNotificationsRead(req.user._id);
    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  })
);

router.patch(
  '/notifications/:id/read',
  asyncHandler(async (req, res) => {
    await markNotificationRead(req.user._id, req.params.id);
    res.status(200).json({ success: true, message: 'Notification marked as read' });
  })
);

export default router;
