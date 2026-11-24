/**
 * Authentication and session tests: signup, login, logout, /me, cookie flags,
 * bcrypt storage, duplicate emails, generic credential errors and JWT tampering.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { startApi } from '../test-support/harness.js';

const api = await startApi({ JWT_EXPIRES_IN: '2h' });
const { User } = await import('../src/models/User.js');

const sessionCookie = (response) =>
  response.setCookies.find((value) => value.startsWith('tf_session=')) ?? '';

test('authentication and session API', async (t) => {
  let alice;

  await t.test('signs up, sets an HttpOnly Lax cookie and hashes the password', async () => {
    const { session, response } = await api.signup('Alice Forge', 'Alice@Example.com');

    assert.equal(response.status, 201);
    assert.equal(response.data.success, true);
    assert.equal(response.data.data.user.email, 'alice@example.com');
    assert.equal(response.data.data.user.password, undefined);
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);

    const cookie = sessionCookie(response);
    assert.ok(cookie, 'session cookie missing');
    assert.match(cookie, /httponly/i);
    assert.match(cookie, /samesite=lax/i);
    assert.match(cookie, /path=\//i);
    // JWT_EXPIRES_IN=2h above: the cookie must track the token lifetime.
    assert.match(cookie, /max-age=7200/i);
    assert.doesNotMatch(cookie, /secure/i);
    assert.ok(session.cookie.startsWith('tf_session='));

    const stored = await User.findOne({ email: 'alice@example.com' }).select('+password');
    assert.ok(stored);
    assert.notEqual(stored.password, 'super-secret-1');
    assert.match(stored.password, /^\$2[aby]\$12\$/);
    assert.equal(await bcrypt.compare('super-secret-1', stored.password), true);

    const defaultQuery = await User.findOne({ email: 'alice@example.com' });
    assert.equal(defaultQuery.password, undefined, 'password must be select:false by default');

    alice = session;
  });

  await t.test('rejects a duplicate email case-insensitively without creating a user', async () => {
    const { response } = await api.signup('Alice Clone', 'ALICE@example.com');

    assert.equal(response.status, 409);
    assert.equal(response.data.code, 'EMAIL_IN_USE');
    assert.equal(response.data.success, false);
    assert.ok(Array.isArray(response.data.errors));
    assert.equal(await User.countDocuments({ email: 'alice@example.com' }), 1);
  });

  await t.test('returns field-level validation errors for bad signup input', async () => {
    const cases = [
      { body: { name: 'A', email: 'ok@example.com', password: 'super-secret-1' }, field: 'name' },
      { body: { name: 'Valid Name', email: 'not-an-email', password: 'super-secret-1' }, field: 'email' },
      { body: { name: 'Valid Name', email: 'ok@example.com', password: 'short' }, field: 'password' },
      {
        body: {
          name: 'Valid Name',
          email: 'ok@example.com',
          password: 'super-secret-1',
          confirmPassword: 'different-1',
        },
        field: 'confirmPassword',
      },
    ];

    for (const { body, field } of cases) {
      const response = await api.request(null, '/api/auth/signup', { method: 'POST', body });
      assert.equal(response.status, 400, JSON.stringify(body));
      assert.equal(response.data.success, false);
      assert.equal(response.data.code, 'VALIDATION_ERROR');
      assert.ok(Array.isArray(response.data.errors));
      assert.ok(
        response.data.errors.some((issue) => issue.field === field),
        `expected an error for ${field}: ${JSON.stringify(response.data.errors)}`,
      );
    }

    assert.equal(await User.countDocuments({ email: 'ok@example.com' }), 0);
  });

  await t.test('uses one generic error for unknown emails and wrong passwords', async () => {
    const unknown = await api.request(null, '/api/auth/login', {
      method: 'POST',
      body: { email: 'nobody@example.com', password: 'super-secret-1' },
    });
    const wrong = await api.request(null, '/api/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'wrong-password' },
    });

    for (const response of [unknown, wrong]) {
      assert.equal(response.status, 401);
      assert.equal(response.data.code, 'INVALID_CREDENTIALS');
      assert.equal(response.data.message, 'Email or password is incorrect.');
      assert.equal(response.data.data, undefined);
    }
  });

  await t.test('logs in with valid credentials and authenticates /me', async () => {
    const session = api.jar();
    const login = await api.request(session, '/api/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'super-secret-1' },
    });

    assert.equal(login.status, 200);
    assert.equal(login.data.data.user.name, 'Alice Forge');
    assert.ok(sessionCookie(login));
    assert.match(login.headers.get('cache-control') ?? '', /no-store/);

    const me = await api.request(session, '/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.data.success, true);
    assert.equal(me.data.data.user.email, 'alice@example.com');
    assert.equal(me.data.data.user.password, undefined);
    assert.match(me.headers.get('cache-control') ?? '', /no-store/);
  });

  await t.test('rejects missing, tampered, foreign-signed and malformed tokens', async () => {
    const noCookie = await api.request(null, '/api/auth/me');
    assert.equal(noCookie.status, 401);
    assert.equal(noCookie.data.success, false);

    const validResponse = await api.request(alice, '/api/auth/me');
    const validToken = alice.cookie.split('=')[1];
    assert.equal(validResponse.status, 200);

    const cases = {
      tampered: `${validToken.slice(0, -2)}xy`,
      'wrong secret': jwt.sign({ sub: '507f1f77bcf86cd799439011' }, 'a-different-secret-value-0123456789', {
        expiresIn: '1h',
        algorithm: 'HS256',
        issuer: 'thumbforge-api',
        audience: 'thumbforge-web',
      }),
      'malformed subject': jwt.sign({ sub: 'not-an-object-id' }, process.env.JWT_SECRET, {
        expiresIn: '1h',
        algorithm: 'HS256',
        issuer: 'thumbforge-api',
        audience: 'thumbforge-web',
      }),
      'wrong issuer': jwt.sign({ sub: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET, {
        expiresIn: '1h',
        algorithm: 'HS256',
        issuer: 'someone-else',
        audience: 'thumbforge-web',
      }),
    };

    for (const [name, token] of Object.entries(cases)) {
      const response = await api.request(
        { cookie: `tf_session=${token}` },
        '/api/auth/me',
      );
      assert.equal(response.status, 401, `${name} should be rejected`);
      assert.equal(response.data.success, false);
      assert.equal(response.data.code, 'UNAUTHORIZED');
    }
  });

  await t.test('logout clears the cookie and ends the session', async () => {
    const session = api.jar();
    await api.request(session, '/api/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'super-secret-1' },
    });
    assert.ok(session.cookie);

    const logout = await api.request(session, '/api/auth/logout', { method: 'POST' });
    assert.equal(logout.status, 200);
    assert.equal(logout.data.success, true);
    assert.equal(session.cookie, '', 'jar should drop the cleared cookie');

    const cleared = sessionCookie(logout);
    assert.ok(cleared);
    assert.match(cleared, /expires=thu, 01 jan 1970/i);

    const me = await api.request(null, '/api/auth/me');
    assert.equal(me.status, 401);
  });
});

test.after(async () => {
  await api.stop();
});
