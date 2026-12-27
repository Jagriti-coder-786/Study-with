import { Router } from 'express';
import {
  getMe,
  patchMe,
  patchAvatar,
  patchPassword,
  getByUsername,
} from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  updateProfileSchema,
  updateAvatarSchema,
  changePasswordSchema,
} from '../validators/user.validator.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { blockUser, unblockUser } from '../services/social.service.js';

const router = Router();

router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, validate(updateProfileSchema), patchMe);
router.patch('/me/avatar', requireAuth, validate(updateAvatarSchema), patchAvatar);
router.patch('/me/password', requireAuth, validate(changePasswordSchema), patchPassword);
router.post(
  '/:id/block',
  requireAuth,
  asyncHandler(async (req, res) => {
    await blockUser(req.user._id, req.params.id);
    res.status(200).json({ success: true, message: 'User blocked' });
  })
);
router.delete(
  '/:id/block',
  requireAuth,
  asyncHandler(async (req, res) => {
    await unblockUser(req.user._id, req.params.id);
    res.status(200).json({ success: true, message: 'User unblocked' });
  })
);
router.get('/:username', getByUsername);

export default router;
