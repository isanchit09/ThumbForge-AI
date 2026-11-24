/**
 * Generation and history API integration tests.
 *
 * Boots the real Express app with mock image generation and the local storage
 * driver, so no Gemini or Cloudinary account is needed. Covers success,
 * response shape, metadata fetch, ownership, deletion, quota/rate limiting and
 * the upload-cleanup path when persistence fails.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const uploadDir = path.join(os.tmpdir(), `thumbforge-gen-test-${Date.now()}`);

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'memory';
process.env.GEMINI_MOCK_IMAGES = 'true';
process.env.STORAGE_DRIVER = 'local';
process.env.UPLOAD_DIR = uploadDir;
process.env.JWT_SECRET = 'generation-test-secret-0123456789abcdef';
process.env.GENERATE_MAX_PER_WINDOW = '1';
process.env.GENERATE_WINDOW_MINUTES = '5';
process.env.GENERATE_DAILY_LIMIT = '5';
process.env.LOG_LEVEL = 'silent';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { Thumbnail } = await import('../src/models/Thumbnail.js');

const app = createApp();
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

await connectDatabase();

function jar() {
  let cookie = '';
  return {
    absorb(response) {
      for (const raw of response.headers.getSetCookie?.() ?? []) {
        if (raw.startsWith('tf_session=')) cookie = raw.split(';')[0];
      }
    },
    get cookie() {
      return cookie;
    },
  };
}

async function request(session, route, { method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(session?.cookie ? { cookie: session.cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  session?.absorb(response);
  const data = await response.json();
  return { status: response.status, data };
}

async function signup(name, email) {
  const session = jar();
  const response = await request(session, '/api/auth/signup', {
    method: 'POST',
    body: { name, email, password: 'super-secret-1', confirmPassword: 'super-secret-1' },
  });
  assert.equal(response.status, 201);
  return session;
}

const payload = {
  title: 'Rate Limited Render',
  prompt: 'A modular server rack glowing on a dark studio floor',
  aspectRatio: '16:9',
  palette: 'cyber',
  style: 'cinematic',
  resolution: '1K',
};

test('generation and history API', async (t) => {
  const alice = await signup('Alice Render', 'alice-render@example.com');

  await t.test('generates, persists and returns the saved record', async () => {
    const response = await request(alice, '/api/thumbnails/generate', { method: 'POST', body: payload });

    assert.equal(response.status, 201);
    assert.equal(response.data.success, true);
    assert.match(response.data.message, /generated/i);
    assert.ok(response.data.data.thumbnail.id);
    assert.equal(response.data.data.thumbnail.title, payload.title);
    assert.equal(response.data.data.thumbnail.category, '');
    assert.equal(response.data.data.thumbnail.imageSize, '1K');
    assert.equal(response.data.data.meta.model, 'mock-placeholder');

    const stored = await Thumbnail.findById(response.data.data.thumbnail.id).lean();
    assert.ok(stored);
    assert.equal(stored.title, payload.title);
    assert.ok(stored.cloudinaryPublicId);
    assert.ok(stored.imageUrl.startsWith('/api/thumbnails/'));
    assert.ok(stored.byteSize > 0);

    t.diagnostic(`thumbnail ${stored._id} persisted`);
  });

  const thumbnailId = (await Thumbnail.findOne({ title: payload.title }).lean())._id.toString();

  await t.test('fetches one thumbnail by id', async () => {
    const response = await request(alice, `/api/thumbnails/${thumbnailId}`);
    assert.equal(response.status, 200);
    assert.equal(response.data.data.thumbnail.id, thumbnailId);
    assert.equal(response.data.data.thumbnail.title, payload.title);
  });

  await t.test('lists paginated history', async () => {
    const response = await request(alice, '/api/thumbnails?page=1&limit=24');
    assert.equal(response.status, 200);
    assert.equal(response.data.data.total, 1);
    assert.equal(response.data.data.page, 1);
    assert.equal(response.data.data.hasMore, false);
    assert.equal(response.data.data.thumbnails[0].id, thumbnailId);
  });

  await t.test('applies the generation rate limit with a structured 429', async () => {
    const response = await request(alice, '/api/thumbnails/generate', { method: 'POST', body: payload });
    assert.equal(response.status, 429);
    assert.equal(response.data.success, false);
    assert.equal(response.data.code, 'RATE_LIMITED');
    assert.ok(Array.isArray(response.data.errors));
  });

  const bob = await signup('Bob Render', 'bob-render@example.com');

  await t.test('enforces ownership on read and delete', async () => {
    const read = await request(bob, `/api/thumbnails/${thumbnailId}`);
    assert.equal(read.status, 404);

    const image = await request(bob, `/api/thumbnails/${thumbnailId}/image`);
    assert.equal(image.status, 404);

    const remove = await request(bob, `/api/thumbnails/${thumbnailId}`, { method: 'DELETE' });
    assert.equal(remove.status, 404);

    // Listing is scoped by the authenticated user id, never a client filter.
    const bobList = await request(bob, '/api/thumbnails?page=1&limit=24');
    assert.equal(bobList.status, 200);
    assert.equal(bobList.data.data.total, 0);
    assert.deepEqual(bobList.data.data.thumbnails, []);

    const aliceStillThere = await request(alice, `/api/thumbnails/${thumbnailId}`);
    assert.equal(aliceStillThere.status, 200);
  });

  await t.test('cleans up the uploaded image when MongoDB persistence fails', async () => {
    await fs.rm(uploadDir, { recursive: true, force: true });
    const originalCreate = Thumbnail.create;
    let response;
    try {
      Thumbnail.create = async () => {
        throw new Error('simulated persistence failure');
      };
      response = await request(bob, '/api/thumbnails/generate', { method: 'POST', body: payload });
    } finally {
      Thumbnail.create = originalCreate;
    }

    assert.equal(response.status, 500);
    assert.equal(response.data.success, false);
    assert.doesNotMatch(response.data.message, /simulated|mongo|stack/i);

    const leftovers = await fs.readdir(uploadDir).catch(() => []);
    assert.deepEqual(leftovers, []);
  });

  await t.test('deletes the owner record and stored image', async () => {
    const remove = await request(alice, `/api/thumbnails/${thumbnailId}`, { method: 'DELETE' });
    assert.equal(remove.status, 200);
    assert.equal(remove.data.data.id, thumbnailId);

    const after = await request(alice, `/api/thumbnails/${thumbnailId}`);
    assert.equal(after.status, 404);

    const count = await Thumbnail.countDocuments({});
    assert.equal(count, 0);
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
  await fs.rm(uploadDir, { recursive: true, force: true });
});
