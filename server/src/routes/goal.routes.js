import { Router } from 'express';
import { getGoals, postGoal, patchGoal, goalsProgress } from '../controllers/goal.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createGoalSchema, updateGoalSchema } from '../validators/goal.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/', getGoals);
router.get('/progress', goalsProgress);
router.post('/', validate(createGoalSchema), postGoal);
router.patch('/:id', validate(updateGoalSchema), patchGoal);

export default router;
