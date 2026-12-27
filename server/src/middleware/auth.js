import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { User } from '../models/User.js';

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Authentication required'));
  }

  const token = authHeader.slice(7).trim();
  try {
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user || user.accountStatus !== 'active') {
      return next(new ApiError(401, 'Account is not active or does not exist'));
    }
    req.user = user;
    next();
  } catch {
    return next(new ApiError(401, 'Invalid or expired access token'));
  }
}
