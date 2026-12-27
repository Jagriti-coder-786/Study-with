import { Router } from 'express';
import {
  getTasks,
  postTask,
  getTask,
  patchTask,
  completeTask,
  removeTask,
} from '../controllers/task.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createTaskSchema, updateTaskSchema } from '../validators/task.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/', getTasks);
router.post('/', validate(createTaskSchema), postTask);
router.get('/:id', getTask);
router.patch('/:id', validate(updateTaskSchema), patchTask);
router.patch('/:id/complete', completeTask);
router.delete('/:id', removeTask);

export default router;
