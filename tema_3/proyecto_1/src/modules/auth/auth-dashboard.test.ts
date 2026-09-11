import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { openDatabase, runMigrations } from '../../db/index.js';

describe('Auth Dashboard Integration Tests', () => {
  let app: any;
  let db: any;

  beforeEach(() => {
    db = openDatabase(':memory:');
    runMigrations(db);
    app = createApp({ db });
  });

  async function getAuthToken(email = 'user@example.com') {
    const reg = await request(app)
      .post('/auth/register')
      .send({
        email,
        password: 'password123',
        name: 'Test User',
      });
    return reg.body.token;
  }

  it('should return zeros for a user without URLs', async () => {
    const token = await getAuthToken();
    const response = await request(app)
      .get('/auth/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      summary: { totalUrls: 0, totalClicks: 0 },
      trends: [],
    });
  });

  it('should return correct stats for a user with URLs and clicks', async () => {
    const token = await getAuthToken();

    // Create a URL
    const urlRes = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://example.com' });
    const shortCode = urlRes.body.shortCode;

    // Simulate some clicks
    await request(app).get(`/urls/${shortCode}`);
    await request(app).get(`/urls/${shortCode}`);
    await request(app).get(`/urls/${shortCode}`);

    const response = await request(app)
      .get('/auth/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      totalUrls: 1,
      totalClicks: 3,
    });
    expect(response.body.trends).toHaveLength(1);
    expect(response.body.trends[0].count).toBe(3);
  });

  it('should return 401 when requesting dashboard without token', async () => {
    const response = await request(app).get('/auth/dashboard');
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('unauthorized');
  });

  it('should return 401 when requesting dashboard with invalid token', async () => {
    const response = await request(app)
      .get('/auth/dashboard')
      .set('Authorization', 'Bearer invalid-token');
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('unauthorized');
  });
});
