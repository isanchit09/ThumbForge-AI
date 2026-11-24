import { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';

/**
 * Validate `req.body` against a Zod schema and replace it with the parsed,
 * normalized data. Validation failures return a 400 with field-level details.
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));

      return next(
        new ApiError(400, 'VALIDATION_ERROR', details[0]?.message ?? 'Please check the submitted values.', details),
      );
    }

    req.body = result.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.query ?? {});

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'query',
        message: issue.message,
      }));

      return next(
        new ApiError(400, 'VALIDATION_ERROR', details[0]?.message ?? 'Check the query parameters.', details),
      );
    }

    req.validatedQuery = result.data;
    return next();
  };
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export { z };
