import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { generateLimiter } from '../middleware/rateLimit.js';
import { generateSchema, paginationSchema } from '../validation/schemas.js';
import {
  download,
  generate,
  getImage,
  getOne,
  list,
  remove,
} from '../controllers/thumbnailController.js';

export const thumbnailRoutes = Router();

thumbnailRoutes.use(requireAuth);

thumbnailRoutes.post('/generate', generateLimiter, validateBody(generateSchema), generate);
thumbnailRoutes.get('/', validateQuery(paginationSchema), list);
thumbnailRoutes.get('/:id', getOne);
thumbnailRoutes.get('/:id/image', getImage);
thumbnailRoutes.get('/:id/download', download);
thumbnailRoutes.delete('/:id', remove);
