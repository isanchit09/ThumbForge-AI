import { createUser, authenticate } from '../services/authService.js';
import { issueSession, clearSession } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function signup(req, res) {
  const user = await createUser(req.body);
  res.set('Cache-Control', 'no-store');
  issueSession(res, user._id);

  return sendSuccess(res, {
    status: 201,
    message: 'Account created. Welcome to ThumbForge.',
    data: { user: user.toPublic() },
  });
}

export async function login(req, res) {
  const user = await authenticate(req.body);
  res.set('Cache-Control', 'no-store');
  issueSession(res, user._id);

  return sendSuccess(res, {
    message: 'Signed in.',
    data: { user: user.toPublic() },
  });
}

export async function logout(_req, res) {
  clearSession(res);
  return sendSuccess(res, { message: 'Signed out.', data: null });
}

export async function me(req, res) {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, {
    message: 'Session restored.',
    data: { user: req.user.toPublic() },
  });
}
