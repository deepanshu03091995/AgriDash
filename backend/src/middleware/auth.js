import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import User from '../models/User.js';

/** Verifies the Bearer JWT and loads the fresh user onto req.user. */
export const protect = catchAsync(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) throw new ApiError(401, 'Authentication required. Please log in.');

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new ApiError(401, 'Session expired or invalid. Please log in again.');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw new ApiError(401, 'This account no longer exists or is deactivated.');
  req.user = user;
  next();
});

/** Role-based access control: authorize('admin', 'manager') */
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, `Your role '${req.user?.role}' is not allowed to perform this action.`));
  }
  next();
};
