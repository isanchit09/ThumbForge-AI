import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`No API route matches ${req.method} ${req.originalUrl}.`));
}

export function errorHandler(error, req, res, _next) {
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Something went wrong on our side. Please try again.';
  let details;

  if (error instanceof ApiError) {
    status = error.status;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error?.name === 'ValidationError') {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = error.message;
  } else if (error?.name === 'CastError') {
    status = 400;
    code = 'INVALID_ID';
    message = 'That identifier is not valid.';
  } else if (error?.code === 11000) {
    status = 409;
    code = 'DUPLICATE_KEY';
    message = 'That value is already taken.';
  } else if (error?.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'The request body is too large.';
  } else if (error instanceof SyntaxError && 'body' in error) {
    status = 400;
    code = 'INVALID_JSON';
    message = 'The request body is not valid JSON.';
  }

  if (status >= 500) {
    logger.error({ err: error, method: req.method, url: req.originalUrl }, 'Unhandled request error');
  }

  if (res.headersSent) {
    return res.end();
  }

  return res.status(status).json({
    success: false,
    message,
    code,
    errors: Array.isArray(details) ? details : details ? [details] : [],
  });
}

export function requireSameOrigin(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const origin = req.get('origin');
  if (!origin) return next(); // non-browser clients (curl, smoke tests)

  const allowed = new Set([...env.clientOrigins, `${req.protocol}://${req.get('host')}`]);
  if (allowed.has(origin)) return next();

  return next(
    new ApiError(403, 'CROSS_ORIGIN_BLOCKED', 'This request came from an untrusted origin and was blocked.'),
  );
}
