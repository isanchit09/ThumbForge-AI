/**
 * Shared test harness.
 *
 * Boots the real Express app against an in-memory MongoDB with placeholder
 * image generation and the local storage driver, so suites need no Gemini or
 * Cloudinary account. `startApi` must run before the app modules are imported,
 * because `config/env.js` validates `process.env` at import time.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export async function startApi(overrides = {}) {
  const uploadDir = path.join(
    os.tmpdir(),
    `thumbforge-test-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  );

  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = 'memory';
  process.env.GEMINI_MOCK_IMAGES = 'true';
  process.env.STORAGE_DRIVER = 'local';
  process.env.UPLOAD_DIR = uploadDir;
  process.env.JWT_SECRET = 'test-session-secret-0123456789abcdefghijkl';
  process.env.JWT_EXPIRES_IN = '2h';
  process.env.LOG_LEVEL = 'silent';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';
  process.env.GENERATE_MAX_PER_WINDOW = '50';
  process.env.GENERATE_WINDOW_MINUTES = '5';
  process.env.GENERATE_DAILY_LIMIT = '20';
  Object.assign(process.env, overrides);

  const db = await import('../src/config/db.js');
  await db.connectDatabase();

  const { createApp } = await import('../src/app.js');
  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  function jar() {
    let cookie = '';
    return {
      absorb(response) {
        for (const raw of response.headers.getSetCookie?.() ?? []) {
          if (!raw.startsWith('tf_session=')) continue;
          const pair = raw.split(';')[0];
          cookie = pair === 'tf_session=' ? '' : pair;
        }
      },
      get cookie() {
        return cookie;
      },
    };
  }

  async function request(session, route, { method = 'GET', body, headers = {}, rawBody } = {}) {
    const response = await fetch(`${baseUrl}${route}`, {
      method,
      headers: {
        ...(body !== undefined || rawBody !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(session?.cookie ? { cookie: session.cookie } : {}),
        ...headers,
      },
      body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
    });

    session?.absorb?.(response);

    const contentType = response.headers.get('content-type') ?? '';
    const data = contentType.includes('application/json') ? await response.json() : null;

    return {
      status: response.status,
      headers: response.headers,
      setCookies: response.headers.getSetCookie?.() ?? [],
      data,
    };
  }

  async function signup(name, email, password = 'super-secret-1') {
    const session = jar();
    const response = await request(session, '/api/auth/signup', {
      method: 'POST',
      body: { name, email, password, confirmPassword: password },
    });
    return { session, response };
  }

  async function stop() {
    await new Promise((resolve) => server.close(resolve));
    await db.disconnectDatabase();
    await fs.rm(uploadDir, { recursive: true, force: true });
  }

  return { baseUrl, request, jar, signup, server, stop, uploadDir };
}
