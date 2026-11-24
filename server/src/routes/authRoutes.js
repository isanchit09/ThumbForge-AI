import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { loginSchema, signupSchema } from '../validation/schemas.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { login, logout, me, signup } from '../controllers/authController.js';

export const authRoutes = Router();

authRoutes.post('/signup', authLimiter, validateBody(signupSchema), signup);
authRoutes.post('/login', authLimiter, validateBody(loginSchema), login);
authRoutes.post('/logout', logout);
authRoutes.get('/me', requireAuth, me);
