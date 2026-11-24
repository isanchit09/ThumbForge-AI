import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const BCRYPT_ROUNDS = 12;

// A real bcrypt hash (cost 12) of a throwaway password. Comparing against it
// when the account does not exist keeps the response time of a failed sign-in
// close to a wrong-password attempt, so timing does not reveal which emails are
// registered. A malformed placeholder would return immediately and defeat this.
const DUMMY_PASSWORD_HASH = '$2b$12$hEIKUdrrycsLSW4HqOBGM.9o.bryMyfQYS0hLOIB//Q74AYg6xE7G';

export async function createUser({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await User.exists({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict('EMAIL_IN_USE', 'An account with that email already exists. Try signing in instead.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ name: name.trim(), email: normalizedEmail, password: passwordHash });
  return user;
}

export async function authenticate({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  // Compare against a dummy hash when the account is missing so that response
  // timing does not reveal which emails are registered.
  const hash = user?.password ?? DUMMY_PASSWORD_HASH;
  const ok = await bcrypt.compare(password, hash);

  if (!user || !ok) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }

  user.password = undefined;
  return user;
}
