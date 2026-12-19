// Integration tests for GET /api/stats counts, date windows, and user isolation.

import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Application from '../src/models/Application.js';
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

// Returns a Date offset by the given number of days relative to now for repeatable date-window tests.
function daysFromNow(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(10, 0, 0, 0);
  return date;
}

describe('Stats API', () => {
  beforeAll(async () => {
    await connectTestDb();
  }, 30000);

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  // Scenario: A newly registered user with no applications receives zero counts for all five statuses and empty follow-ups.
  test('returns zero counts for all five statuses when user has no applications', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');

    const response = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.stats.totalApplications).toBe(0);
    expect(response.body.stats.addedLast7Days).toBe(0);
    expect(response.body.stats.upcomingFollowUps).toBe(0);
    expect(response.body.stats.upcomingFollowUpList).toEqual([]);
    expect(response.body.stats.statusCounts).toEqual({
      wishlist: 0,
      applied: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    });
  });

  // Scenario: Creating applications across multiple statuses produces accurate per-status counts and totalApplications.
  test('calculates counts per status accurately', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');

    const records = [
      { company: 'Stripe', role: 'SWE Intern', status: 'applied' },
      { company: 'Figma', role: 'Frontend Intern', status: 'applied' },
      { company: 'Linear', role: 'Backend Intern', status: 'interview' },
      { company: 'Vercel', role: 'Full Stack Intern', status: 'offer' },
      { company: 'Notion', role: 'Product Intern', status: 'wishlist' },
    ];

    for (const record of records) {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send(record);
    }

    const response = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.stats.totalApplications).toBe(5);
    expect(response.body.stats.statusCounts).toEqual({
      wishlist: 1,
      applied: 2,
      interview: 1,
      offer: 1,
      rejected: 0,
    });
  });

  // Scenario: addedLast7Days excludes records older than 7 days, and upcomingFollowUps only counts dates from today through 7 days ahead.
  test('calculates addedLast7Days and upcomingFollowUps accurately', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');

    const oldApp = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'OldCorp',
        role: 'Backend Dev',
        status: 'applied',
        followUpDate: daysFromNow(-2).toISOString(),
      });

    // Update raw collection to bypass Mongoose timestamps and simulate a 10-day-old record.
    await Application.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(oldApp.body.application._id) },
      { $set: { createdAt: daysFromNow(-10) } }
    );

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'DueSoonCo',
        role: 'Frontend Dev',
        status: 'interview',
        followUpDate: daysFromNow(2).toISOString(),
      });

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'LaterCo',
        role: 'Full Stack Dev',
        status: 'applied',
        followUpDate: daysFromNow(10).toISOString(),
      });

    const response = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.stats.totalApplications).toBe(3);
    expect(response.body.stats.addedLast7Days).toBe(2);
    expect(response.body.stats.upcomingFollowUps).toBe(1);
    expect(response.body.stats.upcomingFollowUpList).toHaveLength(1);
    expect(response.body.stats.upcomingFollowUpList[0].company).toBe('DueSoonCo');
  });

  // Scenario: The unauthenticated stats endpoint is protected.
  test('rejects unauthenticated stats requests', async () => {
    const response = await request(app).get('/api/stats');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  // Scenario: Follow-ups due today and exactly 7 days ahead are both included.
  test('includes follow-ups at both date-window boundaries', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    const exactlySevenDaysAhead = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'TodayCo',
        role: 'SWE',
        status: 'applied',
        followUpDate: startOfToday.toISOString(),
      });

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'DaySevenCo',
        role: 'SWE',
        status: 'interview',
        followUpDate: exactlySevenDaysAhead.toISOString(),
      });

    const response = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.stats.upcomingFollowUps).toBe(2);
  });

  // Scenario: The follow-up list is sorted soonest-first and capped at five items.
  test('sorts and limits the upcoming follow-up list', async () => {
    const token = await registerAndGetToken('Ada', 'ada@example.com');

    for (let day = 6; day >= 1; day -= 1) {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send({
          company: `Company-${day}`,
          role: 'SWE',
          status: 'applied',
          followUpDate: daysFromNow(day).toISOString(),
        });
    }

    const response = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.stats.upcomingFollowUps).toBe(6);
    expect(response.body.stats.upcomingFollowUpList).toHaveLength(5);
    expect(response.body.stats.upcomingFollowUpList.map((item) => item.company)).toEqual([
      'Company-1',
      'Company-2',
      'Company-3',
      'Company-4',
      'Company-5',
    ]);
  });

  // Scenario: One user's stats endpoint never includes applications belonging to another user.
  test('isolates stats so one user never sees another user applications', async () => {
    const adaToken = await registerAndGetToken('Ada', 'ada@example.com');
    const graceToken = await registerAndGetToken('Grace', 'grace@example.com');

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${adaToken}`)
      .send({
        company: 'Stripe',
        role: 'SWE Intern',
        status: 'offer',
        followUpDate: daysFromNow(1).toISOString(),
      });

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${graceToken}`)
      .send({
        company: 'Figma',
        role: 'UI Intern',
        status: 'applied',
      });

    const graceStats = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${graceToken}`);

    expect(graceStats.status).toBe(200);
    expect(graceStats.body.stats.totalApplications).toBe(1);
    expect(graceStats.body.stats.upcomingFollowUps).toBe(0);
    expect(graceStats.body.stats.statusCounts).toEqual({
      wishlist: 0,
      applied: 1,
      interview: 0,
      offer: 0,
      rejected: 0,
    });
  });
});
