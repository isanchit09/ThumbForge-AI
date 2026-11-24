import pino from 'pino';
import { env } from '../config/env.js';

/** Secrets that must never reach a log line, wherever they appear. */
export const LOG_REDACT_PATHS = [
  'req.headers.cookie',
  'req.headers.authorization',
  'res.headers["set-cookie"]',
  'req.body.password',
  'req.body.confirmPassword',
  '*.password',
  '*.confirmPassword',
  '*.token',
  '*.jwt',
  '*.apiKey',
  '*.api_key',
  '*.apiSecret',
  '*.authorization',
  '*.cookie',
  '*.headers.authorization',
  '*.headers.cookie',
  '*.headers["x-goog-api-key"]',
  '*.config.headers',
  '*.request.headers',
  '*.buffer',
  '*.base64',
];

export const logger = pino({
  level: env.logLevel,
  base: { service: 'thumbforge-api' },
  redact: {
    paths: LOG_REDACT_PATHS,
    censor: '[redacted]',
  },
});
