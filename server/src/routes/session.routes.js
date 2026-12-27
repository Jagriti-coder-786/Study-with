import { Router } from 'express';
import {
  start,
  pause,
  resume,
  complete,
  cancel,
  active,
  history,
  getOne,
} from '../controllers/session.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { startSessionSchema, completeSessionSchema } from '../validators/session.validator.js';

const router = Router();

router.use(requireAuth);
router.post('/start', validate(startSessionSchema), start);
router.post('/:id/pause', pause);
router.post('/:id/resume', resume);
router.post('/:id/complete', validate(completeSessionSchema), complete);
router.post('/:id/cancel', cancel);
router.get('/active', active);
router.get('/history', history);
router.get('/:id', getOne);

export default router;
