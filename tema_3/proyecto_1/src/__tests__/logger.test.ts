import { describe, it, expect } from 'vitest';
import request from 'supertest';
import type { NextFunction, Request, Response } from 'express';
import { createApp } from '../app.js';

describe('request logger middleware', () => {
  it('logs GET /health → 200 (Nms) for a successful request', async () => {
    const lines: string[] = [];
    const app = createApp({ logger: (line) => lines.push(line) });

    await request(app).get('/health');

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^GET \/health → 200 \(\d+ms\)$/);
  });

  it('logs the method and path of the request, in that order', async () => {
    const lines: string[] = [];
    const app = createApp({
      logger: (line) => lines.push(line),
      setup: (a) => {
        a.post('/echo', (_req: Request, res: Response) => {
          res.status(201).json({ ok: true });
        });
      },
    });

    await request(app).post('/echo');

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^POST \/echo → 201 \(\d+ms\)$/);
  });

  it('logs 404 responses for unknown routes', async () => {
    const lines: string[] = [];
    const app = createApp({ logger: (line) => lines.push(line) });

    await request(app).get('/nope');

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^GET \/nope → 404 \(\d+ms\)$/);
  });

  it('logs 500 responses with the status from the error handler', async () => {
    const lines: string[] = [];
    const app = createApp({
      logger: (line) => lines.push(line),
      nodeEnv: 'production',
      setup: (a) => {
        a.get('/boom', (_req, _res, next: NextFunction) => {
          next(new Error('kaboom'));
        });
      },
    });

    await request(app).get('/boom');

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^GET \/boom → 500 \(\d+ms\)$/);
  });

  it('never includes the request body in the log line', async () => {
    const lines: string[] = [];
    const app = createApp({
      logger: (line) => lines.push(line),
      setup: (a) => {
        a.post('/login', (req: Request, res: Response) => {
          // Pretend we use the body but never echo it back as a log line.
          void req.body;
          res.status(200).json({ ok: true });
        });
      },
    });

    await request(app)
      .post('/login')
      .send({ username: 'alice', password: 'super-secret-123' });

    expect(lines).toHaveLength(1);
    const logLine = lines[0] ?? '';
    expect(logLine).not.toContain('super-secret-123');
    expect(logLine).not.toContain('alice');
    expect(logLine).toMatch(/^POST \/login → 200 \(\d+ms\)$/);
  });

  it('logs each request exactly once', async () => {
    const lines: string[] = [];
    const app = createApp({ logger: (line) => lines.push(line) });

    await request(app).get('/health');
    await request(app).get('/health');
    await request(app).get('/health');

    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line).toMatch(/^GET \/health → 200 \(\d+ms\)$/);
    }
  });
});
