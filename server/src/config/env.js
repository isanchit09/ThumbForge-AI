import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { DEFAULT_IMAGE_MODEL } from '../services/geminiModels.js';

export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const CLIENT_DIST = path.resolve(SERVER_ROOT, '../client/dist');

dotenv.config({ path: path.join(SERVER_ROOT, '.env'), quiet: true });

const DEV_JWT_SECRET = 'thumbforge-development-secret-change-me-please';
const boolString = z
  .enum(['true', 'false', '1', '0', 'yes', 'no', ''])
  .optional()
  .transform((value) =>
    value === undefined ? undefined : value === 'true' || value === '1' || value === 'yes',
  );

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  MONGODB_URI: z.string().trim().min(1).default('memory'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters').default(DEV_JWT_SECRET),
  JWT_EXPIRES_IN: z.string().trim().default('7d'),
  CLIENT_ORIGIN: z.string().trim().default('http://localhost:5173'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).optional(),
  GEMINI_API_KEY: z.string().trim().optional(),
  GEMINI_IMAGE_MODEL: z.string().trim().default(DEFAULT_IMAGE_MODEL),
  GEMINI_IMAGE_SIZE: z.enum(['1K', '2K', '4K']).default('1K'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(10_000).max(300_000).default(120_000),
  GEMINI_MOCK_IMAGES: boolString,
  STORAGE_DRIVER: z.enum(['cloudinary', 'local']).default('cloudinary'),
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional(),
  CLOUDINARY_API_KEY: z.string().trim().optional(),
  CLOUDINARY_API_SECRET: z.string().trim().optional(),
  CLOUDINARY_FOLDER: z.string().trim().default('thumbforge/thumbnails'),
  CLOUDINARY_DELIVERY: z.enum(['authenticated', 'upload']).default('authenticated'),
  UPLOAD_DIR: z.string().trim().optional(),
  MAX_THUMBNAILS_PER_USER: z.coerce.number().int().min(1).max(5000).default(200),
  GENERATE_MAX_PER_WINDOW: z.coerce.number().int().min(1).max(1000).default(10),
  GENERATE_WINDOW_MINUTES: z.coerce.number().int().min(1).max(1440).default(5),
  GENERATE_DAILY_LIMIT: z.coerce.number().int().min(1).max(10_000).default(40),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  TRUST_PROXY: boolString,
  COOKIE_SECURE: boolString,
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const detail = parsed.error.issues.map((issue) => `  • ${issue.path.join('.')}: ${issue.message}`).join('\n');
  throw new Error(`Invalid environment configuration:\n${detail}`);
}

const raw = parsed.data;
const isProduction = raw.NODE_ENV === 'production';
const mockImages = raw.GEMINI_MOCK_IMAGES ?? false;
const cookieSecure = raw.COOKIE_SECURE ?? isProduction;
// Same-registrable-domain deployments (the recommended setup) work with a
// first-party Lax cookie. Only separate sites need SameSite=None.
const cookieSameSite = raw.COOKIE_SAME_SITE ?? 'lax';

const rawOrigins = raw.CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (rawOrigins.length === 0) {
  throw new Error('CLIENT_ORIGIN must list at least one allowed browser origin.');
}

if (rawOrigins.includes('*')) {
  throw new Error('CLIENT_ORIGIN must be an explicit allowlist; wildcard origins are not allowed with credentials.');
}

const clientOrigins = [
  ...new Set(
    rawOrigins.map((value) => {
      let parsedOrigin;
      try {
        parsedOrigin = new URL(value);
      } catch {
        throw new Error(`CLIENT_ORIGIN contains an invalid origin: ${value}`);
      }
      if (!['http:', 'https:'].includes(parsedOrigin.protocol) || parsedOrigin.pathname !== '/') {
        throw new Error(`CLIENT_ORIGIN must list bare http(s) origins, not paths: ${value}`);
      }
      return parsedOrigin.origin;
    }),
  ),
];

if (isProduction && [DEV_JWT_SECRET, 'replace-with-a-long-random-secret'].includes(raw.JWT_SECRET)) {
  throw new Error('JWT_SECRET must be set to a private random value in production.');
}

if (isProduction && !raw.GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY is required in production (mock image generation is not allowed).');
}

if (isProduction && mockImages) {
  throw new Error('GEMINI_MOCK_IMAGES cannot be enabled in production.');
}

if (isProduction && raw.MONGODB_URI === 'memory') {
  throw new Error('MONGODB_URI must point at a real MongoDB deployment in production.');
}

if (cookieSameSite === 'none' && !cookieSecure) {
  if (isProduction) {
    throw new Error('COOKIE_SAME_SITE=none requires COOKIE_SECURE=true in production.');
  }
  console.warn('[thumbforge] COOKIE_SAME_SITE=none requires COOKIE_SECURE=true; browsers will reject the cookie.');
}

if (isProduction && !cookieSecure) {
  console.warn('[thumbforge] COOKIE_SECURE=false in production; session cookies can travel over HTTP.');
}

if (isProduction && raw.STORAGE_DRIVER === 'local') {
  console.warn('[thumbforge] STORAGE_DRIVER=local in production; generated images live on ephemeral disk.');
}

const cloudinary = {
  cloudName: raw.CLOUDINARY_CLOUD_NAME || '',
  apiKey: raw.CLOUDINARY_API_KEY || '',
  apiSecret: raw.CLOUDINARY_API_SECRET || '',
  folder: raw.CLOUDINARY_FOLDER,
  delivery: raw.CLOUDINARY_DELIVERY,
  configured: Boolean(raw.CLOUDINARY_CLOUD_NAME && raw.CLOUDINARY_API_KEY && raw.CLOUDINARY_API_SECRET),
};

if (raw.STORAGE_DRIVER === 'cloudinary' && !cloudinary.configured) {
  throw new Error(
    'STORAGE_DRIVER=cloudinary requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. ' +
      'Set them, or use STORAGE_DRIVER=local for local development without a Cloudinary account.',
  );
}

const uploadDir = raw.UPLOAD_DIR
  ? path.resolve(SERVER_ROOT, raw.UPLOAD_DIR)
  : path.join(SERVER_ROOT, 'storage', 'thumbnails');

if (raw.STORAGE_DRIVER === 'local') {
  fs.mkdirSync(uploadDir, { recursive: true });
}

export const env = Object.freeze({
  nodeEnv: raw.NODE_ENV,
  isProduction,
  isTest: raw.NODE_ENV === 'test',
  port: raw.PORT,
  mongoUri: raw.MONGODB_URI,
  jwtSecret: raw.JWT_SECRET,
  jwtExpiresIn: raw.JWT_EXPIRES_IN,
  clientOrigin: clientOrigins[0],
  clientOrigins,
  cookieSameSite,
  geminiApiKey: raw.GEMINI_API_KEY || '',
  geminiImageModel: raw.GEMINI_IMAGE_MODEL || DEFAULT_IMAGE_MODEL,
  geminiImageSize: raw.GEMINI_IMAGE_SIZE,
  geminiTimeoutMs: raw.GEMINI_TIMEOUT_MS,
  mockImages,
  storageDriver: raw.STORAGE_DRIVER,
  cloudinary,
  uploadDir,
  maxThumbnailsPerUser: raw.MAX_THUMBNAILS_PER_USER,
  generateMaxPerWindow: raw.GENERATE_MAX_PER_WINDOW,
  generateWindowMinutes: raw.GENERATE_WINDOW_MINUTES,
  generateDailyLimit: raw.GENERATE_DAILY_LIMIT,
  logLevel: raw.LOG_LEVEL,
  trustProxy: raw.TRUST_PROXY ?? isProduction,
  cookieSecure,
  cookieName: 'tf_session',
});
