require('./setup');
const request = require('supertest');
const app = require('../app');

describe('Auth API', () => {
  const userPayload = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'password123',
  };

  it('should sign up a new user', async () => {
    const res = await request(app).post('/api/auth/signup').send(userPayload);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.email).toBe(userPayload.email);
  });

  it('should not sign up with an existing email', async () => {
    await request(app).post('/api/auth/signup').send(userPayload);
    const res = await request(app).post('/api/auth/signup').send(userPayload);
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should reject signup with invalid payload', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'A', email: 'not-an-email', password: '123' });
    expect(res.statusCode).toBe(400);
  });

  it('should log in with correct credentials', async () => {
    await request(app).post('/api/auth/signup').send(userPayload);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: userPayload.email, password: userPayload.password });
    expect(res.statusCode).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('should reject login with wrong password', async () => {
    await request(app).post('/api/auth/signup').send(userPayload);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: userPayload.email, password: 'wrongpassword' });
    expect(res.statusCode).toBe(401);
  });

  it('should return current user with valid access token', async () => {
    const signupRes = await request(app).post('/api/auth/signup').send(userPayload);
    const token = signupRes.body.accessToken;

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.user.email).toBe(userPayload.email);
  });

  it('should reject protected route with no token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });
});
