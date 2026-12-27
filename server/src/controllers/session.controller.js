import { asyncHandler } from '../utils/asyncHandler.js';
import {
  startSession,
  pauseSession,
  resumeSession,
  completeSession,
  cancelSession,
  getActiveSession,
  getSessionHistory,
  getSessionById,
} from '../services/session.service.js';

export const start = asyncHandler(async (req, res) => {
  const session = await startSession(req.user._id, req.body);
  res.status(201).json({ success: true, data: { session } });
});

export const pause = asyncHandler(async (req, res) => {
  const session = await pauseSession(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { session } });
});

export const resume = asyncHandler(async (req, res) => {
  const session = await resumeSession(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { session } });
});

export const complete = asyncHandler(async (req, res) => {
  const session = await completeSession(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { session } });
});

export const cancel = asyncHandler(async (req, res) => {
  const session = await cancelSession(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { session } });
});

export const active = asyncHandler(async (req, res) => {
  const session = await getActiveSession(req.user._id);
  res.status(200).json({ success: true, data: { session } });
});

export const history = asyncHandler(async (req, res) => {
  const sessions = await getSessionHistory(req.user._id, req.query);
  res.status(200).json({ success: true, data: { sessions } });
});

export const getOne = asyncHandler(async (req, res) => {
  const session = await getSessionById(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { session } });
});
