import { Router } from 'express';
import {
  getSubjects,
  postSubject,
  getSubject,
  patchSubject,
  removeSubject,
} from '../controllers/subject.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createSubjectSchema, updateSubjectSchema } from '../validators/subject.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/', getSubjects);
router.post('/', validate(createSubjectSchema), postSubject);
router.get('/:id', getSubject);
router.patch('/:id', validate(updateSubjectSchema), patchSubject);
router.delete('/:id', removeSubject);

export default router;
