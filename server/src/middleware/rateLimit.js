import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { env } from '../config/env.js';

const shared = {
  standardHeaders: 'draft-8',
  legacyHeaders: false,
};

export const globalLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Too many requests. Please slow down.',
    errors: [],
  },
});

export const authLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Too many sign-in attempts. Please wait a few minutes and try again.',
    errors: [],
  },
});

export const generateLimiter = rateLimit({
  ...shared,
  windowMs: env.generateWindowMinutes * 60 * 1000,
  limit: env.generateMaxPerWindow,
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip),
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'You have generated a lot in a short time. Please wait a few minutes before trying again.',
    errors: [],
  },
});
