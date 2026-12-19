// Integration tests for application CRUD, validation, ownership isolation, and auth protection.

import request from 'supertest';
import app from '../src/app.js';
import { clearTestDb, closeTestDb, connectTestDb } from './testDb.js';

// Registers a test user via the API and returns their JWT for authenticated requests.
async function registerAndGetToken(name, email) {
  const response = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });

  return response.body.token;
}

describe('Applications API', () => {
  beforeAll(async () => {
    await connectTestDb();
  }, 30000);

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  // Scenario: Calling GET /api/applications without a JWT token fails with 401 unauthorized.
  test('rejects unauthenticated access without a token', async () => {
    const response = await request(app).get('/api/applications');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  // Scenario: Creating an application with valid data saves it and returns 201 with the created record.
  test('creates a new application for the authenticated user', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');

    const response = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Stripe',
        role: 'Backend Intern',
        status: 'applied',
        location: 'Remote',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.application.company).toBe('Stripe');
    expect(response.body.application.role).toBe('Backend Intern');
    expect(response.body.application.status).toBe('applied');
  });

  // Scenario: Creating an application missing required company and role fields fails validation with 400.
  test('returns 400 when application creation fails validation', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');

    const response = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: '',
        role: '',
        status: 'invalid_status',
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBeDefined();
  });

  // Scenario: Fetching applications returns only records owned by the caller and returns 404 for another user's ID.
  test('returns only the logged-in user own applications', async () => {
    const adaToken = await registerAndGetToken('Ada', 'ada@example.com');
    const graceToken = await registerAndGetToken('Grace', 'grace@example.com');

    const adaCreate = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${adaToken}`)
      .send({ company: 'Stripe', role: 'SWE Intern' });

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${graceToken}`)
      .send({ company: 'Figma', role: 'Product Intern' });

    const graceList = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${graceToken}`);

    expect(graceList.status).toBe(200);
    expect(graceList.body.total).toBe(1);
    expect(graceList.body.data).toHaveLength(1);
    expect(graceList.body.data[0].company).toBe('Figma');

    // Grace requesting Ada's application ID must receive 404 instead of Ada's data.
    const crossUserGet = await request(app)
      .get(`/api/applications/${adaCreate.body.application._id}`)
      .set('Authorization', `Bearer ${graceToken}`);

    expect(crossUserGet.status).toBe(404);
    expect(crossUserGet.body.success).toBe(false);
  });

  // Scenario: Updating an owned application persists the new status and returns 200.
  test('updates an owned application', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');

    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ company: 'Vercel', role: 'Frontend Intern', status: 'applied' });

    const appId = created.body.application._id;

    const updated = await request(app)
      .put(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'interview', notes: 'Technical screen scheduled' });

    expect(updated.status).toBe(200);
    expect(updated.body.success).toBe(true);
    expect(updated.body.application.status).toBe('interview');
    expect(updated.body.application.notes).toBe('Technical screen scheduled');
  });

  // Scenario: Another authenticated user cannot update or delete an application owned by Ada.
  test('rejects cross-user update and delete attempts with 404', async () => {
    const adaToken = await registerAndGetToken('Ada', 'ada@example.com');
    const graceToken = await registerAndGetToken('Grace', 'grace@example.com');

    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${adaToken}`)
      .send({ company: 'Stripe', role: 'SWE Intern', status: 'applied' });

    const appId = created.body.application._id;

    const crossUserUpdate = await request(app)
      .put(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${graceToken}`)
      .send({ status: 'offer' });

    const crossUserDelete = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${graceToken}`);

    expect(crossUserUpdate.status).toBe(404);
    expect(crossUserUpdate.body.success).toBe(false);
    expect(crossUserDelete.status).toBe(404);
    expect(crossUserDelete.body.success).toBe(false);

    const adaFetch = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${adaToken}`);

    expect(adaFetch.status).toBe(200);
    expect(adaFetch.body.application.status).toBe('applied');
  });

  // Scenario: Deleting an owned application removes it so subsequent fetches no longer return it.
  test('deletes an owned application', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');

    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ company: 'Linear', role: 'Full Stack Intern' });

    const appId = created.body.application._id;

    const deleted = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleted.status).toBe(200);
    expect(deleted.body.success).toBe(true);

    const fetchAfterDelete = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(fetchAfterDelete.status).toBe(404);
  });
});
