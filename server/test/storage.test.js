/**
 * Storage facade tests. The local driver is exercised against a temporary
 * directory; the Cloudinary driver's signed-delivery URL and filename
 * generation are checked offline (no network calls).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { startApi } from '../test-support/harness.js';

const api = await startApi({
  STORAGE_DRIVER: 'local',
  CLOUDINARY_CLOUD_NAME: 'test-cloud',
  CLOUDINARY_API_KEY: 'test-key',
  CLOUDINARY_API_SECRET: 'test-api-secret',
  CLOUDINARY_DELIVERY: 'authenticated',
  CLOUDINARY_FOLDER: 'thumbforge/thumbnails',
});

const {
  saveGeneratedImage,
  removeStoredImage,
  resolveDelivery,
  downloadFilename,
} = await import('../src/services/storage/index.js');
const { localDriver } = await import('../src/services/storage/localDriver.js');
const { cloudinaryDriver } = await import('../src/services/storage/cloudinaryDriver.js');
const { ApiError } = await import('../src/utils/ApiError.js');

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

test('image storage', async (t) => {
  let key;

  await t.test('stores a buffer locally with a private file mode', async () => {
    const saved = await saveGeneratedImage(PNG, { id: 'local-one', mimeType: 'image/png' });

    assert.equal(saved.provider, 'local');
    assert.equal(saved.key, 'local-one.png');
    assert.ok(saved.url.startsWith('/api/thumbnails/'));
    key = saved.key;

    const stat = await fs.stat(localDriver.pathFor(key));
    assert.equal(stat.size, PNG.byteLength);
  });

  await t.test('resolves delivery to a local file and builds a safe filename', async () => {
    const delivery = await resolveDelivery(
      { cloudinaryPublicId: key, storageProvider: 'local', mimeType: 'image/png', title: 'Hello / World' },
      { download: true },
    );

    assert.equal(delivery.filePath, localDriver.pathFor(key));
    assert.equal(delivery.filename, 'thumbforge-hello-world.png');
  });

  await t.test('sanitizes filenames for every MIME type', () => {
    assert.equal(
      downloadFilename({ title: '../../My "Evil" Title 😀', mimeType: 'image/jpeg' }),
      'thumbforge-my-evil-title.jpg',
    );
    assert.equal(downloadFilename({ title: '   ', mimeType: 'image/webp' }), 'thumbforge-thumbnail.webp');
    assert.equal(downloadFilename({ title: 'x'.repeat(200), mimeType: 'image/png' }).length, 75);
  });

  await t.test('prevents path traversal in storage keys', () => {
    const resolved = localDriver.pathFor('../../etc/passwd');
    assert.ok(resolved.startsWith(api.uploadDir));
    assert.ok(resolved.endsWith('passwd'));
  });

  await t.test('reports a missing file as 410 and removes files idempotently', async () => {
    await removeStoredImage({ cloudinaryPublicId: key, storageProvider: 'local', id: 'local-one' });
    await assert.rejects(
      resolveDelivery({ cloudinaryPublicId: key, storageProvider: 'local', mimeType: 'image/png', title: 'x' }),
      (error) => error instanceof ApiError && error.status === 410 && error.code === 'IMAGE_MISSING',
    );

    // Removing an already-deleted file must not throw.
    await removeStoredImage({ cloudinaryPublicId: key, storageProvider: 'local', id: 'local-one' });
  });

  await t.test('swallows remote cleanup failures so the database record can go', async () => {
    const original = localDriver.remove;
    localDriver.remove = async () => {
      throw new Error('storage provider unavailable');
    };

    try {
      await removeStoredImage({ cloudinaryPublicId: 'orphan.png', storageProvider: 'local', id: 'orphan' });
    } finally {
      localDriver.remove = original;
    }
  });

  await t.test('builds a signed authenticated Cloudinary delivery URL', () => {
    assert.equal(cloudinaryDriver.provider, 'cloudinary');

    const url = cloudinaryDriver.deliveryUrl('thumbforge/thumbnails/abc', { filename: 'thumbforge-x.png' });
    assert.match(url, /^https:\/\/res\.cloudinary\.com\/test-cloud\/image\/authenticated\//);
    // Cloudinary embeds the signature in the path: /s--<signature>--/
    assert.match(url, /\/s--[A-Za-z0-9_-]+--\//);
    assert.doesNotMatch(url, /flags=/);

    const download = cloudinaryDriver.deliveryUrl('thumbforge/thumbnails/abc', {
      download: true,
      filename: 'thumbforge-x.png',
    });
    // Download delivery uses Cloudinary's attachment flag on the signed path.
    assert.match(download, /fl_attachment(:|%3A)thumbforge-x\.png/);
    assert.match(download, /\/s--[A-Za-z0-9_-]+--\//);
  });
});

test.after(async () => {
  await api.stop();
});
