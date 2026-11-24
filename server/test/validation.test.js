/**
 * Request-validation and API-boundary tests for auth-protected routes:
 * generate body enums/limits, pagination bounds, authentication requirements
 * and safe handling of invalid identifiers.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApi } from '../test-support/harness.js';

const api = await startApi({ GENERATE_MAX_PER_WINDOW: '50' });

const validPayload = {
  title: 'A Valid Thumbnail',
  prompt: 'A determined creator at a glowing workstation with floating interfaces',
  aspectRatio: '16:9',
  palette: 'cyber',
  style: 'cinematic',
  resolution: '1K',
};

const fieldNames = (response) => response.data.errors.map((issue) => issue.field);

test('request validation', async (t) => {
  const { session, response: signup } = await api.signup('Val Idation', 'val@example.com');
  assert.equal(signup.status, 201);

  await t.test('requires authentication on every thumbnail route', async () => {
    const cases = [
      ['GET', '/api/thumbnails'],
      ['POST', '/api/thumbnails/generate'],
      ['GET', '/api/thumbnails/507f1f77bcf86cd799439011'],
      ['DELETE', '/api/thumbnails/507f1f77bcf86cd799439011'],
      ['GET', '/api/account'],
    ];

    for (const [method, route] of cases) {
      const response = await api.request(null, route, {
        method,
        ...(method === 'POST' ? { body: validPayload } : {}),
      });
      assert.equal(response.status, 401, `${method} ${route}`);
      assert.equal(response.data.success, false);
      assert.equal(response.data.code, 'UNAUTHORIZED');
    }
  });

  await t.test('rejects missing and out-of-range generation fields', async () => {
    const cases = [
      [{ ...validPayload, title: '' }, 'title'],
      [{ ...validPayload, title: 'x'.repeat(81) }, 'title'],
      [{ ...validPayload, prompt: 'too short' }, 'prompt'],
      [{ ...validPayload, prompt: 'x'.repeat(601) }, 'prompt'],
      [{ ...validPayload, aspectRatio: '21:9' }, 'aspectRatio'],
      [{ ...validPayload, palette: 'unknown' }, 'palette'],
      [{ ...validPayload, style: 'watercolour' }, 'style'],
      [{ ...validPayload, resolution: '8K' }, 'resolution'],
      [{ ...validPayload, niche: 'n'.repeat(61) }, 'niche'],
      [{ ...validPayload, customColors: { primary: 'blue', accent: '#FFD166' } }, 'customColors.primary'],
      [{ ...validPayload, customColors: { primary: '#FF5A1F' } }, 'customColors.accent'],
    ];

    for (const [body, field] of cases) {
      const response = await api.request(session, '/api/thumbnails/generate', { method: 'POST', body });
      assert.equal(response.status, 400, JSON.stringify(body));
      assert.equal(response.data.code, 'VALIDATION_ERROR');
      assert.ok(Array.isArray(response.data.errors));
      assert.ok(fieldNames(response).includes(field), `${field}: ${JSON.stringify(response.data.errors)}`);
    }
  });

  await t.test('accepts a valid payload after rejections', async () => {
    const response = await api.request(session, '/api/thumbnails/generate', {
      method: 'POST',
      body: { ...validPayload, niche: 'Technology' },
    });

    assert.equal(response.status, 201);
    assert.equal(response.data.data.thumbnail.title, validPayload.title);
    assert.equal(response.data.data.thumbnail.category, 'Technology');
  });

  await t.test('rejects invalid pagination values', async () => {
    const cases = [
      ['?page=0', 'page'],
      ['?page=abc', 'page'],
      ['?page=10001', 'page'],
      ['?limit=0', 'limit'],
      ['?limit=61', 'limit'],
      ['?limit=abc', 'limit'],
    ];

    for (const [query, field] of cases) {
      const response = await api.request(session, `/api/thumbnails${query}`);
      assert.equal(response.status, 400, query);
      assert.equal(response.data.code, 'VALIDATION_ERROR');
      assert.ok(fieldNames(response).includes(field), `${query}: ${JSON.stringify(response.data.errors)}`);
    }
  });

  await t.test('defaults pagination and reports totals', async () => {
    const response = await api.request(session, '/api/thumbnails');

    assert.equal(response.status, 200);
    assert.equal(response.data.data.page, 1);
    assert.equal(response.data.data.limit, 24);
    assert.equal(response.data.data.total, 1);
    assert.equal(response.data.data.hasMore, false);
  });

  await t.test('returns 404 for malformed and unknown identifiers', async () => {
    for (const id of ['not-an-id', '507f1f77bcf86cd799439011']) {
      const response = await api.request(session, `/api/thumbnails/${id}`);
      assert.equal(response.status, 404, id);
      assert.equal(response.data.code, 'NOT_FOUND');
    }
  });

  await t.test('rejects non-object bodies', async () => {
    const response = await api.request(session, '/api/thumbnails/generate', {
      method: 'POST',
      body: ['not', 'an', 'object'],
    });
    assert.equal(response.status, 400);
    assert.equal(response.data.code, 'VALIDATION_ERROR');
  });
});

test.after(async () => {
  await api.stop();
});
