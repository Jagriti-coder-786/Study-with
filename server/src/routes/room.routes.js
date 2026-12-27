import { Router } from 'express';
import {
  getRooms,
  postRoom,
  getRoom,
  patchRoom,
  removeRoom,
  postJoin,
  postLeave,
  getMembers,
  postInvitation,
  postJoinByInvitation,
  removeInvitation,
  getMessages,
  removeMessage,
  startSession,
  pauseSession,
  resumeSession,
  completeSession,
  activeSession,
  sessionHistory,
} from '../controllers/room.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createRoomSchema,
  updateRoomSchema,
  joinRoomSchema,
  createInvitationSchema,
  joinByInvitationSchema,
  startRoomTimerSchema,
} from '../validators/room.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', getRooms);
router.post('/', validate(createRoomSchema), postRoom);
router.post('/join-by-invitation', validate(joinByInvitationSchema), postJoinByInvitation);

router.get('/:id', getRoom);
router.patch('/:id', validate(updateRoomSchema), patchRoom);
router.delete('/:id', removeRoom);

router.post('/:id/join', validate(joinRoomSchema), postJoin);
router.post('/:id/leave', postLeave);
router.get('/:id/members', getMembers);

router.post('/:id/invitations', validate(createInvitationSchema), postInvitation);
router.delete('/:id/invitations/:invitationId', removeInvitation);

router.get('/:id/messages', getMessages);
router.delete('/:id/messages/:messageId', removeMessage);

router.post('/:id/sessions/start', validate(startRoomTimerSchema), startSession);
router.post('/:id/sessions/pause', pauseSession);
router.post('/:id/sessions/resume', resumeSession);
router.post('/:id/sessions/complete', completeSession);
router.get('/:id/sessions/active', activeSession);
router.get('/:id/sessions/history', sessionHistory);

export default router;
