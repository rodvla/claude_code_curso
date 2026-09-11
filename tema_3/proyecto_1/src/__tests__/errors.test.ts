import { describe, it, expect } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { createApp } from '../app.js';

describe('404 handler', () => {
  it('returns 404 JSON for an unknown route', async () => {
    const app = createApp();

    const response = await request(app).get('/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: 'not_found' });
    expect(response.body.message).toContain('/does-not-exist');
  });

  it('includes the HTTP method in the 404 message', async () => {
    const app = createApp();

    const response = await request(app).post('/missing');

    expect(response.status).toBe(404);
    expect(response.body.message).toMatch(/POST/);
    expect(response.body.message).toContain('/missing');
  });

  it('does not swallow /health', async () => {
    const app = createApp();

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('routes injected via the setup hook are matched before the 404 catch-all', async () => {
    const app = createApp({
      setup: (a) => {
        a.get('/known', (_req, res) => {
          res.status(200).json({ ok: true });
        });
      },
    });

    const response = await request(app).get('/known');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });
});

describe('global error handler', () => {
  function addBoomRoute(a: ReturnType<typeof createApp>, path: string, payload: unknown): void {
    a.get(path, (_req: Request, _res: Response, next: NextFunction) => {
      next(payload);
    });
  }

  it('returns 500 for an unhandled error in production without leaking details', async () => {
    const app = createApp({
      nodeEnv: 'production',
      setup: (a) => addBoomRoute(a, '/boom', new Error('secret internal detail')),
    });

    const response = await request(app).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: 'internal_error',
      message: 'Internal server error',
    });
    expect(JSON.stringify(response.body)).not.toContain('secret internal detail');
  });

  it('includes the error message in development mode', async () => {
    const app = createApp({
      nodeEnv: 'development',
      setup: (a) => addBoomRoute(a, '/boom-dev', new Error('debug me please')),
    });

    const response = await request(app).get('/boom-dev');

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({
      error: 'internal_error',
      message: 'Internal server error',
    });
    expect(response.body.details).toBe('debug me please');
  });

  it('the server keeps responding after a route throws', async () => {
    const app = createApp({
      nodeEnv: 'production',
      setup: (a) => addBoomRoute(a, '/boom', new Error('kaboom')),
    });

    const first = await request(app).get('/boom');
    const second = await request(app).get('/health');
    const third = await request(app).get('/boom');

    expect(first.status).toBe(500);
    expect(second.status).toBe(200);
    expect(third.status).toBe(500);
  });

  it('handles non-Error throws (strings, plain objects) gracefully', async () => {
    const app = createApp({
      nodeEnv: 'development',
      setup: (a) => {
        addBoomRoute(a, '/throw-string', 'a raw string error');
        addBoomRoute(a, '/throw-object', { code: 42, reason: 'odd' });
      },
    });

    const stringResponse = await request(app).get('/throw-string');
    const objectResponse = await request(app).get('/throw-object');

    expect(stringResponse.status).toBe(500);
    expect(stringResponse.body.details).toBe('a raw string error');

    expect(objectResponse.status).toBe(500);
    expect(objectResponse.body.details).toBe('[object Object]');
  });
});
