import { describe, it, expect } from 'vitest';
import { validateSignup, validateLogin, validateContact } from '../utils/validation';

describe('validateSignup', () => {
  it('returns errors for empty fields', () => {
    const errors = validateSignup({ name: '', email: '', password: '' });
    expect(errors.name).toBeDefined();
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  it('rejects invalid email', () => {
    const errors = validateSignup({ name: 'Jane', email: 'not-an-email', password: 'abc123' });
    expect(errors.email).toBeDefined();
  });

  it('rejects short password', () => {
    const errors = validateSignup({ name: 'Jane', email: 'jane@test.com', password: '123' });
    expect(errors.password).toBeDefined();
  });

  it('rejects password without a number', () => {
    const errors = validateSignup({ name: 'Jane', email: 'jane@test.com', password: 'abcdefgh' });
    expect(errors.password).toBeDefined();
  });

  it('passes for valid input', () => {
    const errors = validateSignup({ name: 'Jane', email: 'jane@test.com', password: 'abc123' });
    expect(Object.keys(errors)).toHaveLength(0);
  });
});

describe('validateLogin', () => {
  it('requires email and password', () => {
    const errors = validateLogin({ email: '', password: '' });
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  it('passes for valid input', () => {
    const errors = validateLogin({ email: 'jane@test.com', password: 'x' });
    expect(Object.keys(errors)).toHaveLength(0);
  });
});

describe('validateContact', () => {
  it('requires name, email, phone', () => {
    const errors = validateContact({ name: '', email: '', phone: '' });
    expect(errors.name).toBeDefined();
    expect(errors.email).toBeDefined();
    expect(errors.phone).toBeDefined();
  });

  it('rejects invalid phone number', () => {
    const errors = validateContact({ name: 'John', email: 'john@test.com', phone: 'abc' });
    expect(errors.phone).toBeDefined();
  });

  it('passes for valid input', () => {
    const errors = validateContact({ name: 'John', email: 'john@test.com', phone: '+1-202-555-0143' });
    expect(Object.keys(errors)).toHaveLength(0);
  });
});
