import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../services/authService.js';
import { validateRegister, validateLogin } from '../validators/authValidators.js';

const SALT_ROUNDS = 12;

// Used when the email doesn't exist, so a failed login takes as long as a real one
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

export async function register(req, res) {
  const { errors, value } = validateRegister(req.body ?? {});
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  const alreadyExists = await User.exists({ email: value.email });
  if (alreadyExists) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(value.password, SALT_ROUNDS);
  const user = await User.create({ name: value.name, email: value.email, passwordHash });

  // user.toJSON() removes passwordHash, so it is never sent back
  res.status(201).json({ user, token: signToken(user) });
}

export async function login(req, res) {
  const { errors, value } = validateLogin(req.body ?? {});
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // passwordHash is excluded by default, so it has to be requested explicitly here
  const user = await User.findOne({ email: value.email }).select('+passwordHash');

  // Always run bcrypt.compare, so unknown emails and wrong passwords take the same time
  const passwordMatches = await bcrypt.compare(value.password, user ? user.passwordHash : DUMMY_HASH);

  // Same message for unknown email and wrong password
  if (!user || !passwordMatches) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  res.json({ user, token: signToken(user) });
}