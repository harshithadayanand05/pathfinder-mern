const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// bcrypt only uses the first 72 bytes of a password, so longer passwords are rejected
const MAX_PASSWORD_LENGTH = 72;

function readFields(body) {
  return {
    name: typeof body.name === 'string' ? body.name.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim().toLowerCase() : '',
    password: typeof body.password === 'string' ? body.password : '',
  };
}

export function validateRegister(body) {
  const value = readFields(body);
  const errors = {};

  if (!value.name) errors.name = 'Name is required';
  if (!EMAIL_PATTERN.test(value.email)) errors.email = 'Enter a valid email address';
  if (value.password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (value.password.length > MAX_PASSWORD_LENGTH) {
    errors.password = `Password must be at most ${MAX_PASSWORD_LENGTH} characters`;
  }

  return { errors, value };
}

export function validateLogin(body) {
  const value = readFields(body);
  const errors = {};

  if (!EMAIL_PATTERN.test(value.email)) errors.email = 'Enter a valid email address';
  if (!value.password) errors.password = 'Password is required';

  return { errors, value };
}