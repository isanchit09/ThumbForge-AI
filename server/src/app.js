import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';
import { CLIENT_DIST, env } from './config/env.js';
import { logger } from './utils/logger.js';
import { authRoutes } from './routes/authRoutes.js';
import { accountRoutes } from './routes/accountRoutes.js';
import { thumbnailRoutes } from './routes/thumbnailRoutes.js';
import { errorHandler, notFoundHandler, requireSameOrigin } from './middleware/error.js';
import { globalLimiter } from './middleware/rateLimit.js';
import { imageProviderStatus, activeModelName, activeModelImageSizes } from './services/gemini.js';
import { storageStatus } from './services/storage/index.js';
import { sendSuccess } from './utils/apiResponse.js';

export function createApp() {
  const app = express();
  const clientBuild = path.join(CLIENT_DIST, 'index.html');
  const hasClientBuild = fs.existsSync(clientBuild);

  app.disable('x-powered-by');
  if (env.trustProxy) app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: env.clientOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === '/api/health' },
      customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
    }),
  );

  app.get('/api/health', (_req, res) => {
    return sendSuccess(res, {
      message: 'Service is healthy.',
      data: {
        ok: true,
        service: 'thumbforge-api',
        ai: imageProviderStatus(),
        model: env.mockImages ? 'mock-placeholder' : activeModelName(),
        imageSizes: activeModelImageSizes(),
        storage: storageStatus(),
      },
    });
  });

  app.use('/api', globalLimiter, requireSameOrigin);
  app.use('/api/auth', authRoutes);
  app.use('/api/account', accountRoutes);
  app.use('/api/thumbnails', thumbnailRoutes);
  app.use('/api', notFoundHandler);

  if (hasClientBuild) {
    app.use(
      express.static(CLIENT_DIST, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(clientBuild);
    });
  } else {
    app.get('/', (_req, res) => {
      res.type('text/plain').send(
        'ThumbForge AI API is running. Start the client with `npm run dev`, or build it with `npm run build` to serve the app from here.',
      );
    });
  }

  app.use(errorHandler);

  return app;
}
