import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

const base = {
  windowMs: config.rateLimitWindowMs,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests from this IP. Please try again later.' },
};

export const apiLimiter = rateLimit({ ...base, limit: config.rateLimitMax });

export const authLimiter = rateLimit({
  ...base,
  limit: config.authRateLimitMax,
  message: { success: false, message: 'Too many login attempts. Please wait and try again.' },
});
