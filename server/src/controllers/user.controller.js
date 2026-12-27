import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getOwnProfile,
  updateOwnProfile,
  updateAvatar,
  changePassword,
  getPublicProfile,
} from '../services/user.service.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await getOwnProfile(req.user._id);
  res.status(200).json({ success: true, data: { user } });
});

export const patchMe = asyncHandler(async (req, res) => {
  const user = await updateOwnProfile(req.user._id, req.body);
  res.status(200).json({ success: true, data: { user } });
});

export const patchAvatar = asyncHandler(async (req, res) => {
  const user = await updateAvatar(req.user._id, req.body.avatar);
  res.status(200).json({ success: true, data: { user } });
});

export const patchPassword = asyncHandler(async (req, res) => {
  await changePassword(req.user._id, req.body);
  res.status(200).json({ success: true, message: 'Password updated successfully' });
});

export const getByUsername = asyncHandler(async (req, res) => {
  const profile = await getPublicProfile(req.params.username);
  res.status(200).json({ success: true, data: { profile } });
});
