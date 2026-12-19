// Integration tests for user registration, login, validation, and protected /me route.

import request from 'supertest';
import app from '../src/app.js';
import { clearTestDb, closeTestDb, connectTestDb } from './testDb.js';

describe('Auth API', () => {
  beforeAll(async () => {
    await connectTestDb();
  }, 30000);

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  // Scenario: Registering a new user with valid fields creates the account and returns a JWT without exposing the password.
  test('registers a new user with valid data', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'password123',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe('ada@example.com');
    expect(response.body.user.password).toBeUndefined();
  });

  // Scenario: Registering with an invalid email and short password fails express-validator checks with 400.
  test('returns 400 when registration input fails validation', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBeDefined();
  });

  // Scenario: Logging in with the registered email and correct password returns 200 and a JWT.
  test('logs in an existing user with valid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'password123',
    });

    const response = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'password123',
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe('ada@example.com');
  });

  // Scenario: Logging in with a wrong password is rejected with 401 unauthorized.
  test('returns 401 when logging in with an invalid password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'password123',
    });

    const response = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'wrongpassword',
    });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  // Scenario: Requesting GET /api/auth/me without a Bearer token is rejected with 401.
  test('blocks GET /api/auth/me without an auth token', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  // Scenario: Submitting a password longer than bcrypt's 72-character limit fails validation with 400.
  test('returns 400 when password exceeds 72 characters on register', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'a'.repeat(73),
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('72');
  });

  // Scenario: Sending more than 10 login attempts does not trigger HTTP 429 when NODE_ENV is test.
  test('disables auth rate limiting when NODE_ENV is test', async () => {
    const responses = [];

    for (let attempt = 0; attempt < 12; attempt += 1) {
      const response = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'password123',
      });
      responses.push(response);
    }

    for (const response of responses) {
      expect(response.status).toBe(401);
      expect(response.status).not.toBe(429);
    }
  });
});
