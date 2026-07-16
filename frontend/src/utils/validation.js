export const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
export const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

export function validateSignup({ name, email, password }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!email || !EMAIL_REGEX.test(email)) errors.email = 'Enter a valid email address';
  if (!password || password.length < 6) errors.password = 'Password must be at least 6 characters';
  else if (!/\d/.test(password)) errors.password = 'Password must contain at least one number';
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email || !EMAIL_REGEX.test(email)) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateContact({ name, email, phone }) {
  const errors = {};
  if (!name || !name.trim()) errors.name = 'Name is required';
  if (!email || !EMAIL_REGEX.test(email)) errors.email = 'Enter a valid email address';
  if (!phone || !PHONE_REGEX.test(phone)) errors.phone = 'Enter a valid phone number';
  return errors;
}
