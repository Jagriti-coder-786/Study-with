import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  searchUsers,
  sendFriendRequest,
  listFriendRequests,
  respondFriendRequest,
  cancelFriendRequest,
  listFriends,
  removeFriend,
} from '../services/social.service.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const friends = await listFriends(req.user._id);
    res.status(200).json({ success: true, data: { friends } });
  })
);

router.get(
  '/search',
  asyncHandler(async (req, res) => {
    const users = await searchUsers(req.user._id, req.query.q);
    res.status(200).json({ success: true, data: { users } });
  })
);

router.get(
  '/requests',
  asyncHandler(async (req, res) => {
    const requests = await listFriendRequests(req.user._id);
    res.status(200).json({ success: true, data: requests });
  })
);

router.post(
  '/requests',
  asyncHandler(async (req, res) => {
    const result = await sendFriendRequest(req.user._id, req.body.recipientId);
    res.status(201).json({ success: true, data: result });
  })
);

router.patch(
  '/requests/:id/accept',
  asyncHandler(async (req, res) => {
    await respondFriendRequest(req.user._id, req.params.id, 'accept');
    res.status(200).json({ success: true, message: 'Friend request accepted' });
  })
);

router.patch(
  '/requests/:id/reject',
  asyncHandler(async (req, res) => {
    await respondFriendRequest(req.user._id, req.params.id, 'reject');
    res.status(200).json({ success: true, message: 'Friend request rejected' });
  })
);

router.delete(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    await cancelFriendRequest(req.user._id, req.params.id);
    res.status(200).json({ success: true, message: 'Friend request cancelled' });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await removeFriend(req.user._id, req.params.id);
    res.status(200).json({ success: true, message: 'Friend removed' });
  })
);

export default router;
