import { Router } from 'express';
import { overview, weekly, recentActivity } from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/overview', overview);
router.get('/weekly', weekly);
router.get('/recent-activity', recentActivity);

export default router;
