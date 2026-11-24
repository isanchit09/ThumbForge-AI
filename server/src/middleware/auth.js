import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/User.js';

const SESSION_ISSUER = 'thumbforge-api';
const SESSION_AUDIENCE = 'thumbforge-web';
const FALLBACK_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/',
};

export function issueSession(res, userId) {
  const token = jwt.sign({}, env.jwtSecret, {
    subject: String(userId),
    expiresIn: env.jwtExpiresIn,
    algorithm: 'HS256',
    issuer: SESSION_ISSUER,
    audience: SESSION_AUDIENCE,
  });

  // The cookie must not outlive (or expire before) the signed token. Derive its
  // lifetime from the token's own `exp` claim instead of hard-coding 7 days.
  const decoded = jwt.decode(token);
  const maxAge =
    decoded?.exp && decoded?.iat ? (decoded.exp - decoded.iat) * 1000 : FALLBACK_MAX_AGE_MS;

  res.cookie(env.cookieName, token, { ...cookieOptions, maxAge });
}

export function clearSession(res) {
  res.clearCookie(env.cookieName, cookieOptions);
}

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[env.cookieName];
    if (!token) throw ApiError.unauthorized();

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret, {
        algorithms: ['HS256'],
        issuer: SESSION_ISSUER,
        audience: SESSION_AUDIENCE,
      });
    } catch {
      throw ApiError.unauthorized('Your session has expired. Please sign in again.');
    }

    // A token signed with our secret but with a non-ObjectId subject must never
    // reach a Mongoose cast (which would surface as a 400 instead of a 401).
    if (!payload?.sub || !mongoose.isValidObjectId(payload.sub)) {
      throw ApiError.unauthorized('Your session has expired. Please sign in again.');
    }

    const user = await User.findById(payload.sub);
    if (!user) throw ApiError.unauthorized('This account no longer exists.');

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
