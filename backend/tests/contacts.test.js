require('./setup');
const request = require('supertest');
const app = require('../app');

describe('Contacts API', () => {
  let token;

  beforeEach(async () => {
    const signupRes = await request(app).post('/api/auth/signup').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'password123',
    });
    token = signupRes.body.accessToken;
  });

  const authHeader = () => ({ Authorization: `Bearer ${token}` });

  const sampleContact = {
    name: 'John Smith',
    email: 'john@company.com',
    phone: '+1-202-555-0143',
    company: 'Acme Inc',
    status: 'Lead',
    notes: 'Met at conference',
  };

  it('should create a contact', async () => {
    const res = await request(app).post('/api/contacts').set(authHeader()).send(sampleContact);
    expect(res.statusCode).toBe(201);
    expect(res.body.data.name).toBe(sampleContact.name);
  });

  it('should reject contact creation with missing fields', async () => {
    const res = await request(app).post('/api/contacts').set(authHeader()).send({ name: 'X' });
    expect(res.statusCode).toBe(400);
  });

  it('should reject contact creation without auth', async () => {
    const res = await request(app).post('/api/contacts').send(sampleContact);
    expect(res.statusCode).toBe(401);
  });

  it('should list contacts with pagination', async () => {
    for (let i = 0; i < 15; i += 1) {
      await request(app)
        .post('/api/contacts')
        .set(authHeader())
        .send({ ...sampleContact, email: `contact${i}@company.com` });
    }

    const res = await request(app).get('/api/contacts?page=1&limit=10').set(authHeader());
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(10);
    expect(res.body.pagination.total).toBe(15);
    expect(res.body.pagination.totalPages).toBe(2);
  });

  it('should filter contacts by status', async () => {
    await request(app).post('/api/contacts').set(authHeader()).send({ ...sampleContact, status: 'Customer' });
    await request(app).post('/api/contacts').set(authHeader()).send({ ...sampleContact, email: 'lead@company.com', status: 'Lead' });

    const res = await request(app).get('/api/contacts?status=Customer').set(authHeader());
    expect(res.statusCode).toBe(200);
    expect(res.body.data.every((c) => c.status === 'Customer')).toBe(true);
  });

  it('should search contacts by name', async () => {
    await request(app).post('/api/contacts').set(authHeader()).send(sampleContact);
    const res = await request(app).get('/api/contacts?search=John').set(authHeader());
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('should update a contact', async () => {
    const createRes = await request(app).post('/api/contacts').set(authHeader()).send(sampleContact);
    const id = createRes.body.data._id;

    const res = await request(app)
      .put(`/api/contacts/${id}`)
      .set(authHeader())
      .send({ status: 'Customer' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.status).toBe('Customer');
  });

  it('should delete a contact', async () => {
    const createRes = await request(app).post('/api/contacts').set(authHeader()).send(sampleContact);
    const id = createRes.body.data._id;

    const res = await request(app).delete(`/api/contacts/${id}`).set(authHeader());
    expect(res.statusCode).toBe(200);

    const getRes = await request(app).get(`/api/contacts/${id}`).set(authHeader());
    expect(getRes.statusCode).toBe(404);
  });

  it('should log activity on contact creation', async () => {
    await request(app).post('/api/contacts').set(authHeader()).send(sampleContact);
    const res = await request(app).get('/api/activity-logs').set(authHeader());
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].action).toBe('CREATE');
  });
});
