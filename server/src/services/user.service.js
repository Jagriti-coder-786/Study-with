import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { sanitizeUser, logoutAllSessions } from './auth.service.js';

export async function getOwnProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  return sanitizeUser(user);
}

export async function updateOwnProfile(userId, updates) {
  const allowed = {};
  if (updates.fullName !== undefined) allowed.fullName = updates.fullName;
  if (updates.bio !== undefined) allowed.bio = updates.bio;
  if (updates.studyInterests !== undefined) allowed.studyInterests = updates.studyInterests;
  if (updates.education !== undefined) allowed.education = updates.education;
  if (updates.preferences !== undefined) allowed.preferences = updates.preferences;
  if (updates.profileVisibility !== undefined) {
    allowed.profileVisibility = updates.profileVisibility;
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: allowed },
    { new: true, runValidators: true }
  );
  if (!user) throw new ApiError(404, 'User not found');
  return sanitizeUser(user);
}

export async function updateAvatar(userId, avatar) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { avatar } },
    { new: true, runValidators: true }
  );
  if (!user) throw new ApiError(404, 'User not found');
  return sanitizeUser(user);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new ApiError(404, 'User not found');

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  await logoutAllSessions(userId);
}

export async function getPublicProfile(username) {
  const user = await User.findOne({ username: username.toLowerCase(), accountStatus: 'active' });
  if (!user) throw new ApiError(404, 'User not found');

  if (user.profileVisibility === 'private') {
    return {
      username: user.username,
      profileVisibility: 'private',
      message: 'This profile is private.',
    };
  }

  return {
    username: user.username,
    fullName: user.fullName,
    avatar: user.avatar,
    bio: user.bio,
    studyInterests: user.studyInterests,
    education: user.education,
    profileVisibility: user.profileVisibility,
    createdAt: user.createdAt,
  };
}
