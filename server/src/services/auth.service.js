import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { PasswordReset } from '../models/PasswordReset.js';
import { StudyGoal } from '../models/StudyGoal.js';
import { ApiError } from '../utils/ApiError.js';
import { generateOpaqueToken, hashToken, signAccessToken } from '../utils/tokens.js';
import { sendPasswordResetEmail } from './email.service.js';

const BCRYPT_ROUNDS = 12;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000;

export function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    studyInterests: user.studyInterests,
    education: user.education,
    preferences: user.preferences,
    profileVisibility: user.profileVisibility,
    role: user.role,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function issueSessionTokens(user, deviceInfo = {}, existingFamily = null) {
  const rawRefresh = generateOpaqueToken();
  const tokenHash = hashToken(rawRefresh);
  const tokenFamily = existingFamily || crypto.randomUUID();

  const refreshDoc = await RefreshToken.create({
    userId: user._id,
    tokenHash,
    tokenFamily,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    deviceInformation: {
      userAgent: deviceInfo.userAgent || '',
      ip: deviceInfo.ip || '',
    },
  });

  const accessToken = signAccessToken(user);
  return { accessToken, rawRefresh, refreshDoc };
}

export async function registerUser(input, deviceInfo) {
  const existingEmail = await User.findOne({ email: input.email });
  if (existingEmail) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const existingUsername = await User.findOne({ username: input.username });
  if (existingUsername) {
    throw new ApiError(409, 'This username is already taken');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const user = await User.create({
    fullName: input.fullName,
    username: input.username,
    email: input.email,
    passwordHash,
  });

  await StudyGoal.create({
    userId: user._id,
    dailyTargetMinutes: 120,
  });

  const { accessToken, rawRefresh } = await issueSessionTokens(user, deviceInfo);
  return { user: sanitizeUser(user), accessToken, refreshToken: rawRefresh };
}

export async function loginUser({ email, password }, deviceInfo) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.accountStatus !== 'active') {
    throw new ApiError(403, 'Account is suspended or inactive');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const { accessToken, rawRefresh } = await issueSessionTokens(user, deviceInfo);
  return { user: sanitizeUser(user), accessToken, refreshToken: rawRefresh };
}

export async function rotateRefreshToken(rawToken, deviceInfo) {
  if (!rawToken) {
    throw new ApiError(401, 'Refresh token missing');
  }

  const tokenHash = hashToken(rawToken);
  const existing = await RefreshToken.findOne({ tokenHash });

  if (!existing) {
    throw new ApiError(401, 'Invalid refresh token');
  }

  // Reuse detection: if token was already revoked, revoke entire family
  if (existing.revokedAt) {
    await RefreshToken.updateMany(
      { tokenFamily: existing.tokenFamily, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw new ApiError(401, 'Refresh token reuse detected; session revoked');
  }

  if (existing.expiresAt <= new Date()) {
    throw new ApiError(401, 'Refresh token expired');
  }

  const user = await User.findById(existing.userId);
  if (!user || user.accountStatus !== 'active') {
    throw new ApiError(401, 'Account is not active');
  }

  const { accessToken, rawRefresh, refreshDoc } = await issueSessionTokens(
    user,
    deviceInfo,
    existing.tokenFamily
  );

  existing.revokedAt = new Date();
  existing.replacedByTokenId = refreshDoc._id;
  await existing.save();

  return { user: sanitizeUser(user), accessToken, refreshToken: rawRefresh };
}

export async function logoutSession(rawToken) {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await RefreshToken.updateOne(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function logoutAllSessions(userId) {
  await RefreshToken.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email });
  if (!user) {
    return {
      message: 'If an account with that email exists, a reset link has been prepared.',
    };
  }

  const rawToken = generateOpaqueToken();
  const tokenHash = hashToken(rawToken);

  await PasswordReset.create({
    userId: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });

  const emailResult = await sendPasswordResetEmail({ to: user.email, resetToken: rawToken });

  return {
    message: 'If an account with that email exists, a reset link has been prepared.',
    emailDelivery: emailResult,
  };
}

export async function resetPassword({ token, password }) {
  const tokenHash = hashToken(token);
  const resetDoc = await PasswordReset.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!resetDoc) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await User.updateOne({ _id: resetDoc.userId }, { $set: { passwordHash } });

  resetDoc.usedAt = new Date();
  await resetDoc.save();

  // Invalidate all existing sessions after password reset
  await logoutAllSessions(resetDoc.userId);
}
