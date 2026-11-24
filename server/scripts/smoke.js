/**
 * End-to-end API smoke test.
 *
 * Boots the real Express app on a random port with an in-memory MongoDB and
 * placeholder image generation, then exercises the full user journey:
 * auth → generate → list → image → download → isolation → delete → logout.
 *
 * Run with: npm run smoke
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const uploadDir = path.join(os.tmpdir(), `thumbforge-smoke-${Date.now()}`);
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'memory';
process.env.GEMINI_MOCK_IMAGES = 'true';
process.env.STORAGE_DRIVER = 'local';
process.env.JWT_SECRET = 'smoke-test-secret-value-0123456789';
process.env.UPLOAD_DIR = uploadDir;
process.env.LOG_LEVEL = 'error';
process.env.GENERATE_DAILY_LIMIT = '1';
process.env.PORT = '0';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { Thumbnail } = await import('../src/models/Thumbnail.js');
const { User } = await import('../src/models/User.js');

const results = [];
let baseUrl = '';

function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  const mark = condition ? '\u001b[32m✓\u001b[0m' : '\u001b[31m✗\u001b[0m';
  console.log(`${mark} ${name}${condition ? '' : ` — ${detail}`}`);
  if (!condition) throw new Error(`Smoke check failed: ${name} ${detail}`);
}

function jar() {
  let cookie = '';
  return {
    get cookie() {
      return cookie;
    },
    absorb(response) {
      const setCookies = response.headers.getSetCookie?.() ?? [];
      for (const raw of setCookies) {
        if (!raw.startsWith('tf_session=')) continue;
        const pair = raw.split(';')[0];
        const expired = /expires=thu, 01 jan 1970/i.test(raw) || pair === 'tf_session=';
        cookie = expired ? '' : pair;
      }
    },
  };
}

async function request(cookieJar, route, { method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(cookieJar?.cookie ? { cookie: cookieJar.cookie } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  cookieJar?.absorb(response);

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : Buffer.from(await response.arrayBuffer());

  return { status: response.status, headers: response.headers, data };
}

await connectDatabase();
const app = createApp();
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
baseUrl = `http://127.0.0.1:${server.address().port}`;

try {
  const health = await request(null, '/api/health');
  check(
    'health endpoint responds with the standard envelope',
    health.status === 200 && health.data.success === true && health.data.data.ok === true,
    JSON.stringify(health.data),
  );
  check('health reports mock image provider', health.data.data.ai === 'mock');
  check('health reports the storage driver', health.data.data.storage?.driver === 'local', JSON.stringify(health.data.data.storage));

  const alice = jar();
  const signup = await request(alice, '/api/auth/signup', {
    method: 'POST',
    body: { name: 'Alice Forge', email: 'alice@example.com', password: 'super-secret-1' },
  });
  check(
    'signup creates an account with the standard envelope',
    signup.status === 201 &&
      signup.data.success === true &&
      typeof signup.data.message === 'string' &&
      signup.data.data.user.email === 'alice@example.com',
    JSON.stringify(signup.data),
  );
  check('signup sets an http-only session cookie', /httponly/i.test(signup.headers.get('set-cookie') ?? ''));
  check(
    'API never returns password hashes',
    !('password' in signup.data.data.user) && !('passwordHash' in signup.data.data.user),
  );

  const storedUser = await User.findById(signup.data.data.user.id).select('+password');
  const defaultUser = await User.findById(signup.data.data.user.id);
  check(
    'password is stored as a bcrypt hash and excluded by default',
    typeof storedUser?.password === 'string' &&
      storedUser.password.startsWith('$2') &&
      defaultUser?.password === undefined,
    `hashPrefix=${storedUser?.password?.slice(0, 4)} default=${defaultUser?.password}`,
  );

  const me = await request(alice, '/api/auth/me');
  check('session cookie authenticates /me', me.status === 200 && me.data.data.user.name === 'Alice Forge');

  const anon = await request(null, '/api/thumbnails');
  check(
    'gallery requires authentication',
    anon.status === 401 && anon.data.success === false && Array.isArray(anon.data.errors),
    JSON.stringify(anon.data),
  );

  const unknownRoute = await request(null, '/api/does-not-exist');
  check(
    'unknown API routes return a structured 404',
    unknownRoute.status === 404 && unknownRoute.data.success === false && unknownRoute.data.message,
    JSON.stringify(unknownRoute.data),
  );

  const duplicate = await request(null, '/api/auth/signup', {
    method: 'POST',
    body: { name: 'Alice Again', email: 'ALICE@example.com', password: 'super-secret-1' },
  });
  check('duplicate email is rejected case-insensitively', duplicate.status === 409, JSON.stringify(duplicate.data));

  const weak = await request(null, '/api/auth/signup', {
    method: 'POST',
    body: { name: 'Bo', email: 'bo@example.com', password: 'short' },
  });
  check(
    'short passwords are rejected with field errors',
    weak.status === 400 &&
      weak.data.success === false &&
      weak.data.code === 'VALIDATION_ERROR' &&
      weak.data.errors.some((issue) => issue.field === 'password'),
    JSON.stringify(weak.data),
  );

  const mismatch = await request(null, '/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Mia Match',
      email: 'mia@example.com',
      password: 'super-secret-1',
      confirmPassword: 'different-secret',
    },
  });
  check('mismatched password confirmation is rejected', mismatch.status === 400, JSON.stringify(mismatch.data));

  const crossOrigin = await request(null, '/api/auth/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'super-secret-1' },
    headers: { origin: 'https://evil.example' },
  });
  check('foreign origins are blocked on mutations', crossOrigin.status === 403 && crossOrigin.data.code === 'CROSS_ORIGIN_BLOCKED');

  const badPayload = await request(alice, '/api/thumbnails/generate', {
    method: 'POST',
    body: { title: 'Hi', prompt: 'too short', aspectRatio: '16:9', palette: 'ember', style: 'cinematic', resolution: '2K' },
  });
  check('generation validates input', badPayload.status === 400 && badPayload.data.code === 'VALIDATION_ERROR');

  const generated = await request(alice, '/api/thumbnails/generate', {
    method: 'POST',
    body: {
      title: 'I Tested 7 AI Tools',
      prompt: 'A determined creator at a glowing workstation surrounded by floating holographic interfaces',
      aspectRatio: '16:9',
      palette: 'ember',
      style: 'cinematic',
      resolution: '1K',
      niche: 'Technology',
      customColors: { primary: '#FF5A1F', accent: '#FFD166' },
    },
  });
  check(
    'generation returns a saved thumbnail',
    generated.status === 201 &&
      generated.data.success === true &&
      Boolean(generated.data.data.thumbnail?.id),
    JSON.stringify(generated.data),
  );
  const thumbnail = generated.data.data.thumbnail;
  check(
    'thumbnail keeps its category and custom colours',
    thumbnail.category === 'Technology' &&
      thumbnail.colors?.primary === '#FF5A1F' &&
      thumbnail.colors?.accent === '#FFD166' &&
      thumbnail.colors?.palette === 'ember' &&
      thumbnail.imageSize === '1K',
    JSON.stringify(thumbnail),
  );
  check('thumbnail carries generated image urls', thumbnail.imageUrl === `/api/thumbnails/${thumbnail.id}/image`);
  check('thumbnail records its model', generated.data.data.meta?.model === 'mock-placeholder');
  check('thumbnail records the requested image size', generated.data.data.meta?.imageSize === '1K');

  const storedDoc = await Thumbnail.findById(thumbnail.id).lean();
  check(
    'image dimensions and mime type are persisted',
    storedDoc.width === 1280 && storedDoc.height === 720 && storedDoc.mimeType === 'image/png',
    `${storedDoc.width}x${storedDoc.height} ${storedDoc.mimeType}`,
  );
  check(
    'category, colours and image size are persisted',
    storedDoc.category === 'Technology' &&
      storedDoc.colors?.primary === '#FF5A1F' &&
      storedDoc.colors?.palette === 'ember' &&
      storedDoc.imageSize === '1K',
    JSON.stringify({ category: storedDoc.category, colors: storedDoc.colors, imageSize: storedDoc.imageSize }),
  );
  check(
    'stored image reference and public id are populated',
    Boolean(storedDoc.imageUrl) && storedDoc.imageUrl.startsWith('/api/thumbnails/') && Boolean(storedDoc.cloudinaryPublicId),
    JSON.stringify({ imageUrl: storedDoc.imageUrl, publicId: storedDoc.cloudinaryPublicId }),
  );
  check(
    'model allowlists aspect ratio, style, palette and image size',
    Thumbnail.schema.path('aspectRatio').enumValues.includes('16:9') &&
      Thumbnail.schema.path('style').enumValues.includes('cinematic') &&
      Thumbnail.schema.path('colors.palette').enumValues.includes('ember') &&
      Thumbnail.schema.path('imageSize').enumValues.includes('4K'),
  );
  check(
    'gallery index covers user plus newest-first',
    Thumbnail.schema
      .indexes()
      .some(([keys]) => keys.user === 1 && keys.createdAt === -1),
    JSON.stringify(Thumbnail.schema.indexes()),
  );

  const overview = await request(alice, '/api/account');
  check(
    'account overview reports usage',
    overview.status === 200 &&
      overview.data.success === true &&
      overview.data.data.account.totalThumbnails === 1 &&
      overview.data.data.account.generatedToday === 1 &&
      overview.data.data.account.dailyLimit === 1,
    JSON.stringify(overview.data),
  );

  const overQuota = await request(alice, '/api/thumbnails/generate', {
    method: 'POST',
    body: {
      title: 'One Too Many',
      prompt: 'A second render that should be blocked by the daily generation quota',
      aspectRatio: '16:9',
      palette: 'ember',
      style: 'cinematic',
      resolution: '1K',
    },
  });
  check(
    'daily generation quota is enforced',
    overQuota.status === 429 && overQuota.data.code === 'GENERATION_QUOTA_REACHED',
    JSON.stringify(overQuota.data),
  );

  const invalidId = await request(alice, '/api/thumbnails/not-an-object-id');
  check(
    'invalid thumbnail ids are rejected safely',
    invalidId.status === 404 && invalidId.data.success === false,
    JSON.stringify(invalidId.data),
  );

  const image = await request(alice, thumbnail.imageUrl);
  check('thumbnail image is served', image.status === 200 && image.headers.get('content-type')?.startsWith('image/png'));
  check('served image is a real PNG', image.data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])));
  check('served image has bytes', image.data.byteLength > 5000, `bytes=${image.data.byteLength}`);

  const download = await request(alice, thumbnail.downloadUrl);
  check('download sends an attachment filename', /attachment/.test(download.headers.get('content-disposition') ?? ''));

  const list = await request(alice, '/api/thumbnails');
  check(
    'gallery lists the new thumbnail',
    list.status === 200 &&
      list.data.success === true &&
      list.data.data.total === 1 &&
      list.data.data.thumbnails[0].id === thumbnail.id,
  );
  check(
    'gallery response is paginated',
    list.data.data.page === 1 && list.data.data.limit === 24 && list.data.data.hasMore === false,
    JSON.stringify({ page: list.data.data.page, limit: list.data.data.limit, hasMore: list.data.data.hasMore }),
  );

  const emptyPage = await request(alice, '/api/thumbnails?page=2&limit=24');
  check(
    'later pages return no rows',
    emptyPage.status === 200 && emptyPage.data.data.thumbnails.length === 0 && emptyPage.data.data.total === 1,
  );

  const badPage = await request(alice, '/api/thumbnails?page=0');
  check(
    'invalid pagination is rejected',
    badPage.status === 400 &&
      badPage.data.success === false &&
      badPage.data.errors.some((issue) => issue.field === 'page'),
    JSON.stringify(badPage.data),
  );

  const badLimit = await request(alice, '/api/thumbnails?limit=500');
  check(
    'oversized page limits are rejected',
    badLimit.status === 400 && badLimit.data.errors.some((issue) => issue.field === 'limit'),
    JSON.stringify(badLimit.data),
  );

  const invalidColors = await request(alice, '/api/thumbnails/generate', {
    method: 'POST',
    body: {
      title: 'Bad Colours',
      prompt: 'A render with an invalid custom colour value in the payload',
      aspectRatio: '16:9',
      palette: 'ember',
      style: 'cinematic',
      customColors: { primary: 'red', accent: '#FFD166' },
    },
  });
  check(
    'custom colours are validated as hex',
    invalidColors.status === 400 &&
      invalidColors.data.success === false &&
      invalidColors.data.errors.some((issue) => issue.field === 'customColors.primary'),
    JSON.stringify(invalidColors.data),
  );

  const bob = jar();
  const bobSignup = await request(bob, '/api/auth/signup', {
    method: 'POST',
    body: { name: 'Bob Builder', email: 'bob@example.com', password: 'another-secret-2' },
  });
  check('second account can sign up', bobSignup.status === 201);

  // Simulate a metadata write failure after a successful image upload and make
  // sure the orphaned file is removed and the client sees a safe error.
  const filesBeforeCleanup = (await fs.readdir(uploadDir)).sort();
  const originalCreate = Thumbnail.create;
  let cleanupResponse;
  try {
    Thumbnail.create = async () => {
      throw new Error('simulated persistence failure');
    };
    cleanupResponse = await request(bob, '/api/thumbnails/generate', {
      method: 'POST',
      body: {
        title: 'Orphan cleanup',
        prompt: 'A render whose MongoDB write will fail after the upload succeeds',
        aspectRatio: '16:9',
        palette: 'cyber',
        style: 'cinematic',
        resolution: '1K',
      },
    });
  } finally {
    Thumbnail.create = originalCreate;
  }

  const filesAfterCleanup = (await fs.readdir(uploadDir)).sort();
  check(
    'failed persistence removes the orphaned upload',
    cleanupResponse.status === 500 &&
      cleanupResponse.data.success === false &&
      filesAfterCleanup.length === filesBeforeCleanup.length &&
      filesAfterCleanup.every((file, index) => file === filesBeforeCleanup[index]),
    `status=${cleanupResponse.status} before=${filesBeforeCleanup.join(',')} after=${filesAfterCleanup.join(',')}`,
  );
  check(
    'internal errors do not expose raw details',
    !/simulated|mongo|stack/i.test(cleanupResponse.data.message),
    JSON.stringify(cleanupResponse.data),
  );

  const bobList = await request(bob, '/api/thumbnails');
  check('galleries are isolated per user', bobList.status === 200 && bobList.data.data.total === 0);

  const bobOverview = await request(bob, '/api/account');
  check(
    'account usage is isolated per user',
    bobOverview.status === 200 &&
      bobOverview.data.data.account.totalThumbnails === 0 &&
      bobOverview.data.data.account.generatedToday === 0,
    JSON.stringify(bobOverview.data),
  );

  const anonAccount = await request(null, '/api/account');
  check('account overview requires authentication', anonAccount.status === 401);

  const bobPeek = await request(bob, thumbnail.imageUrl);
  check('users cannot read another user\'s image', bobPeek.status === 404);

  const bobDelete = await request(bob, `/api/thumbnails/${thumbnail.id}`, { method: 'DELETE' });
  check('users cannot delete another user\'s thumbnail', bobDelete.status === 404);

  const removed = await request(alice, `/api/thumbnails/${thumbnail.id}`, { method: 'DELETE' });
  check(
    'owner can delete a thumbnail',
    removed.status === 200 && removed.data.success === true && removed.data.data.id === thumbnail.id,
    JSON.stringify(removed.data),
  );

  const afterDelete = await request(alice, thumbnail.imageUrl);
  check('deleted thumbnail image is gone', afterDelete.status === 404);

  const logout = await request(alice, '/api/auth/logout', { method: 'POST' });
  check('logout clears the session', logout.status === 200 && logout.data.success === true, JSON.stringify(logout.data));

  const afterLogout = await request(alice, '/api/auth/me');
  check('session is invalid after logout', afterLogout.status === 401);

  const login = await request(jar(), '/api/auth/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'super-secret-1' },
  });
  check(
    'login succeeds with correct credentials',
    login.status === 200 && login.data.success === true && login.data.data.user.email === 'alice@example.com',
  );

  const wrongPassword = await request(null, '/api/auth/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'not-the-password' },
  });
  check(
    'login rejects wrong credentials',
    wrongPassword.status === 401 && wrongPassword.data.code === 'INVALID_CREDENTIALS' && wrongPassword.data.success === false,
  );

  const files = await fs.readdir(uploadDir);
  check('deleted images are removed from disk', files.length === 0, `remaining=${files.join(',')}`);

  console.log(`\n\u001b[32mAll ${results.length} smoke checks passed.\u001b[0m`);
} finally {
  await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
  await fs.rm(uploadDir, { recursive: true, force: true });
}
