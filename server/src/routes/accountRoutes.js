import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { overview } from '../controllers/accountController.js';

export const accountRoutes = Router();

accountRoutes.get('/', requireAuth, overview);
