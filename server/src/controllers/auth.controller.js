import { asyncHandler } from '../utils/asyncHandler.js';
import {
  registerUser,
  loginUser,
  rotateRefreshToken,
  logoutSession,
  logoutAllSessions,
  requestPasswordReset,
  resetPassword,
  sanitizeUser,
} from '../services/auth.service.js';
import { REFRESH_COOKIE_NAME, getRefreshCookieOptions } from '../utils/tokens.js';

function getDeviceInfo(req) {
  return {
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip || '',
  };
}

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await registerUser(req.body, getDeviceInfo(req));
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.status(201).json({
    success: true,
    data: { user, accessToken },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUser(req.body, getDeviceInfo(req));
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.status(200).json({
    success: true,
    data: { user, accessToken },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  const { user, accessToken, refreshToken } = await rotateRefreshToken(
    rawToken,
    getDeviceInfo(req)
  );
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.status(200).json({
    success: true,
    data: { user, accessToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await logoutSession(rawToken);
  res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());
  res.status(200).json({ success: true, message: 'Logged out' });
});

export const logoutAll = asyncHandler(async (req, res) => {
  await logoutAllSessions(req.user._id);
  res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());
  res.status(200).json({ success: true, message: 'Logged out from all devices' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.body.email);
  res.status(200).json({ success: true, data: result });
});

export const resetPasswordHandler = asyncHandler(async (req, res) => {
  await resetPassword(req.body);
  res.status(200).json({ success: true, message: 'Password has been reset' });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: sanitizeUser(req.user) },
  });
});
