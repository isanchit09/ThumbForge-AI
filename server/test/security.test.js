/**
 * Transport and hardening tests: security headers, CORS allow-listing,
 * same-origin enforcement, body limits, JSON errors, structured 404s and
 * log redaction of cookies/authorization/passwords.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import pino from 'pino';
import { startApi } from '../test-support/harness.js';

const api = await startApi();
const { LOG_REDACT_PATHS } = await import('../src/utils/logger.js');

test('transport security', async (t) => {
  await t.test('sets security headers and hides the Express fingerprint', async () => {
    const response = await api.request(null, '/api/health');

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.match(response.headers.get('content-security-policy') ?? '', /default-src 'self'/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(response.headers.get('x-frame-options'));
    assert.match(response.headers.get('strict-transport-security') ?? '', /max-age=/);
  });

  await t.test('allows the configured origin and omits CORS headers elsewhere', async () => {
    const allowed = await api.request(null, '/api/health', {
      headers: { origin: 'http://localhost:5173' },
    });
    assert.equal(
      allowed.headers.get('access-control-allow-origin'),
      'http://localhost:5173',
    );
    assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');

    const foreign = await api.request(null, '/api/health', {
      headers: { origin: 'https://evil.example' },
    });
    assert.equal(foreign.status, 200);
    assert.equal(foreign.headers.get('access-control-allow-origin'), null);

    const preflightAllowed = await api.request(null, '/api/auth/login', {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    });
    assert.equal(
      preflightAllowed.headers.get('access-control-allow-origin'),
      'http://localhost:5173',
    );

    const preflightForeign = await api.request(null, '/api/auth/login', {
      method: 'OPTIONS',
      headers: {
        origin: 'https://evil.example',
        'access-control-request-method': 'POST',
      },
    });
    assert.equal(preflightForeign.headers.get('access-control-allow-origin'), null);
  });

  await t.test('blocks cross-origin mutations server-side', async () => {
    const blocked = await api.request(null, '/api/auth/logout', {
      method: 'POST',
      headers: { origin: 'https://evil.example' },
    });

    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.success, false);
    assert.equal(blocked.data.code, 'CROSS_ORIGIN_BLOCKED');
    assert.ok(Array.isArray(blocked.data.errors));

    const sameOrigin = await api.request(null, '/api/auth/logout', {
      method: 'POST',
      headers: { origin: 'http://localhost:5173' },
    });
    assert.equal(sameOrigin.status, 200);
  });

  await t.test('rejects malformed JSON and oversized bodies with structured errors', async () => {
    const invalidJson = await api.request(null, '/api/auth/login', {
      method: 'POST',
      rawBody: '{"email": "broken"',
    });
    assert.equal(invalidJson.status, 400);
    assert.equal(invalidJson.data.code, 'INVALID_JSON');
    assert.ok(Array.isArray(invalidJson.data.errors));

    const huge = await api.request(null, '/api/auth/login', {
      method: 'POST',
      rawBody: JSON.stringify({ email: 'a@example.com', password: 'x'.repeat(1_100_000) }),
    });
    assert.equal(huge.status, 413);
    assert.equal(huge.data.code, 'PAYLOAD_TOO_LARGE');
    assert.ok(Array.isArray(huge.data.errors));
    assert.equal(huge.data.data, undefined);
  });

  await t.test('returns a structured 404 for unknown API routes', async () => {
    const response = await api.request(null, '/api/does-not-exist');

    assert.equal(response.status, 404);
    assert.equal(response.data.success, false);
    assert.equal(response.data.code, 'NOT_FOUND');
    assert.ok(Array.isArray(response.data.errors));
    assert.match(response.data.message, /No API route matches/);
  });

  await t.test('redacts cookies, authorization headers and passwords from logs', () => {
    const lines = [];
    const testLogger = pino(
      { redact: { paths: LOG_REDACT_PATHS, censor: '[redacted]' } },
      { write: (line) => lines.push(line) },
    );

    testLogger.info(
      {
        req: {
          headers: {
            cookie: 'tf_session=top-secret-session',
            authorization: 'Bearer top-secret-bearer',
            'x-goog-api-key': 'top-secret-api-key',
          },
        },
        body: { password: 'top-secret-password', email: 'someone@example.com' },
        error: { apiSecret: 'top-secret-cloudinary' },
      },
      'redaction check',
    );

    const output = lines.join('');
    assert.ok(output.length > 0, 'logger wrote nothing');
    assert.doesNotMatch(output, /top-secret/);
    assert.match(output, /\[redacted\]/);
    // Non-secret fields are still logged.
    assert.match(output, /someone@example\.com/);
  });
});

test.after(async () => {
  await api.stop();
});
