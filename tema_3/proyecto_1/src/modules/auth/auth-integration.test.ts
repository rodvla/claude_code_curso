import { describe, it, expect, beforeEach } from 'vitest';
import supertest from 'supertest';
import { createApp } from '../../app.js';
import { openDatabase, runMigrations } from '../../db/index.js';

describe('Auth Integration Tests', () => {
  let app: any;
  let db: any;

  beforeEach(() => {
    db = openDatabase(':memory:');
    runMigrations(db);
    app = createApp({ db });
  });

  it('should register a user successfully', async () => {
    const response = await supertest(app)
      .post('/auth/register')
      .send({
        email: 'newuser@example.com',
        password: 'password123',
        name: 'New User',
      });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('token');
    expect(response.body.user).toMatchObject({
      email: 'newuser@example.com',
      name: 'New User',
    });
  });

  it('should return 400 for invalid email during registration', async () => {
    const response = await supertest(app)
      .post('/auth/register')
      .send({
        email: 'invalid-email',
        password: 'password123',
        name: 'New User',
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('invalid_email');
  });

  it('should return 400 for short password during registration', async () => {
    const response = await supertest(app)
      .post('/auth/register')
      .send({
        email: 'test@example.com',
        password: 'short',
        name: 'New User',
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('password_too_short');
  });

  it('should return 409 for duplicate email', async () => {
    await supertest(app)
      .post('/auth/register')
      .send({
        email: 'dup@example.com',
        password: 'password123',
        name: 'User 1',
      });

    const response = await supertest(app)
      .post('/auth/register')
      .send({
        email: 'dup@example.com',
        password: 'password456',
        name: 'User 2',
      });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('email_exists');
  });

  it('should login successfully', async () => {
    await supertest(app)
      .post('/auth/register')
      .send({
        email: 'login@example.com',
        password: 'password123',
        name: 'Login User',
      });

    const response = await supertest(app)
      .post('/auth/login')
      .send({
        email: 'login@example.com',
        password: 'password123',
      });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('token');
    expect(response.body.user).toMatchObject({
      email: 'login@example.com',
    });
  });

  it('should fail login with wrong password', async () => {
    await supertest(app)
      .post('/auth/register')
      .send({
        email: 'wrongpass@example.com',
        password: 'password123',
        name: 'User',
      });

    const response = await supertest(app)
      .post('/auth/login')
      .send({
        email: 'wrongpass@example.com',
        password: 'wrongpassword',
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('unauthorized');
  });

  it('should fail login with non-existent email', async () => {
    const response = await supertest(app)
      .post('/auth/login')
      .send({
        email: 'nobody@example.com',
        password: 'password123',
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('unauthorized');
  });

  it('should login successfully with email in different case', async () => {
    await supertest(app)
      .post('/auth/register')
      .send({
        email: 'case@example.com',
        password: 'password123',
        name: 'Case User',
      });

    const response = await supertest(app)
      .post('/auth/login')
      .send({
        email: 'CASE@EXAMPLE.COM',
        password: 'password123',
      });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('token');
  });
});
