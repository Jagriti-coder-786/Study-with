import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listPublicRooms,
  createRoom,
  getRoomDetails,
  updateRoom,
  deleteRoom,
  joinRoom,
  leaveRoom,
  listRoomMembers,
  createInvitation,
  joinByInvitation,
  revokeInvitation,
  listMessages,
  deleteMessage,
  startRoomSession,
  pauseRoomSession,
  resumeRoomSession,
  completeRoomSession,
  getActiveRoomSession,
  getRoomSessionHistory,
} from '../services/room.service.js';

export const getRooms = asyncHandler(async (req, res) => {
  const rooms = await listPublicRooms(req.query);
  res.status(200).json({ success: true, data: { rooms } });
});

export const postRoom = asyncHandler(async (req, res) => {
  const room = await createRoom(req.user._id, req.body);
  res.status(201).json({ success: true, data: { room } });
});

export const getRoom = asyncHandler(async (req, res) => {
  const room = await getRoomDetails(req.params.id, req.user._id);
  res.status(200).json({ success: true, data: { room } });
});

export const patchRoom = asyncHandler(async (req, res) => {
  const room = await updateRoom(req.params.id, req.user._id, req.body);
  res.status(200).json({ success: true, data: { room } });
});

export const removeRoom = asyncHandler(async (req, res) => {
  await deleteRoom(req.params.id, req.user._id);
  res.status(200).json({ success: true, message: 'Room archived' });
});

export const postJoin = asyncHandler(async (req, res) => {
  const result = await joinRoom(req.params.id, req.user._id, req.body);
  res.status(200).json({ success: true, data: result });
});

export const postLeave = asyncHandler(async (req, res) => {
  await leaveRoom(req.params.id, req.user._id);
  res.status(200).json({ success: true, message: 'Left room' });
});

export const getMembers = asyncHandler(async (req, res) => {
  const members = await listRoomMembers(req.params.id, req.user._id);
  res.status(200).json({ success: true, data: { members } });
});

export const postInvitation = asyncHandler(async (req, res) => {
  const invitation = await createInvitation(req.params.id, req.user._id, req.body);
  res.status(201).json({ success: true, data: { invitation } });
});

export const postJoinByInvitation = asyncHandler(async (req, res) => {
  const result = await joinByInvitation(req.user._id, req.body.code);
  res.status(200).json({ success: true, data: result });
});

export const removeInvitation = asyncHandler(async (req, res) => {
  await revokeInvitation(req.params.id, req.user._id, req.params.invitationId);
  res.status(200).json({ success: true, message: 'Invitation revoked' });
});

export const getMessages = asyncHandler(async (req, res) => {
  const messages = await listMessages(req.params.id, req.user._id, req.query);
  res.status(200).json({ success: true, data: { messages } });
});

export const removeMessage = asyncHandler(async (req, res) => {
  await deleteMessage(req.params.id, req.user._id, req.params.messageId);
  res.status(200).json({ success: true, message: 'Message deleted' });
});

export const startSession = asyncHandler(async (req, res) => {
  const session = await startRoomSession(req.params.id, req.user._id, req.body);
  res.status(201).json({ success: true, data: { session } });
});

export const pauseSession = asyncHandler(async (req, res) => {
  const session = await pauseRoomSession(req.params.id, req.user._id);
  res.status(200).json({ success: true, data: { session } });
});

export const resumeSession = asyncHandler(async (req, res) => {
  const session = await resumeRoomSession(req.params.id, req.user._id);
  res.status(200).json({ success: true, data: { session } });
});

export const completeSession = asyncHandler(async (req, res) => {
  const session = await completeRoomSession(req.params.id, req.user._id);
  res.status(200).json({ success: true, data: { session } });
});

export const activeSession = asyncHandler(async (req, res) => {
  const session = await getActiveRoomSession(req.params.id, req.user._id);
  res.status(200).json({ success: true, data: { session } });
});

export const sessionHistory = asyncHandler(async (req, res) => {
  const sessions = await getRoomSessionHistory(req.params.id, req.user._id);
  res.status(200).json({ success: true, data: { sessions } });
});
