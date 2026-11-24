/**
 * Every JSON success response uses one envelope:
 * { success: true, message: string, data: object | null }
 * Failures are produced by the central error handler with the mirrored shape.
 */
export function sendSuccess(res, { status = 200, message = 'Request successful.', data = null } = {}) {
  return res.status(status).json({ success: true, message, data });
}
