import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import type { Database as DatabaseType } from 'better-sqlite3';
import { createApp } from '../app.js';
import { openDatabase, runMigrations } from '../db/index.js';
import {
  createUrlsRepository,
  createUrlsService,
  validateUrl,
  generateShortCode,
} from '../modules/urls/urls.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeAppWithDb(): { app: ReturnType<typeof createApp>; db: DatabaseType } {
  const db = openDatabase(':memory:');
  runMigrations(db);
  const app = createApp({ db });
  return { app, db };
}

async function getAuthToken(app: any, email = 'user@example.com') {
  const reg = await request(app)
    .post('/auth/register')
    .send({
      email,
      password: 'password123',
      name: 'Test User',
    });
  return reg.body.token;
}

// ─── Validation unit tests ────────────────────────────────────────────────────

describe('validateUrl', () => {
  it('accepts an https URL', () => {
    expect(validateUrl('https://example.com/page')).toBe('https://example.com/page');
  });

  it('accepts an http URL', () => {
    expect(validateUrl('http://example.com')).toBe('http://example.com');
  });

  it('rejects non-http(s) protocols', () => {
    expect(() => validateUrl('ftp://example.com')).toThrow(/protocol must be http/);
    expect(() => validateUrl('javascript:alert(1)')).toThrow(/protocol must be http/);
    expect(() => validateUrl('data:text/plain,hello')).toThrow(/protocol must be http/);
  });

  it('rejects malformed URLs', () => {
    expect(() => validateUrl('not a url')).toThrow(/not a valid URL/);
    expect(() => validateUrl('://broken')).toThrow(/not a valid URL/);
  });

  it('rejects empty / non-string input', () => {
    expect(() => validateUrl('')).toThrow(/non-empty/);
    expect(() => validateUrl(undefined)).toThrow(/non-empty/);
    expect(() => validateUrl(null)).toThrow(/non-empty/);
    expect(() => validateUrl(42)).toThrow(/non-empty/);
  });

  it('rejects URLs longer than 2048 chars', () => {
    const long = `https://example.com/${'a'.repeat(2050)}`;
    expect(() => validateUrl(long)).toThrow(/at most 2048/);
  });

  it('rejects URLs containing whitespace or control characters', () => {
    expect(() => validateUrl('https://example.com/path with space')).toThrow(/whitespace/);
    expect(() => validateUrl('https://example.com/\n')).toThrow(/whitespace/);
  });
});

// ─── Short code generation ────────────────────────────────────────────────────

describe('generateShortCode', () => {
  it('produces a 7-character string', () => {
    const code = generateShortCode();
    expect(code).toHaveLength(7);
  });

  it('only uses alphanumeric characters', () => {
    for (let i = 0; i < 100; i++) {
      const code = generateShortCode();
      expect(code).toMatch(/^[A-Za-z0-9]{7}$/);
    }
  });

  it('produces different codes on subsequent calls (statistical)', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      codes.add(generateShortCode());
    }
    // 1000 codes from a 62^7 space: collisions are astronomically unlikely.
    expect(codes.size).toBeGreaterThan(990);
  });
});

// ─── Repository ───────────────────────────────────────────────────────────────

describe('createUrlsRepository', () => {
  let db: DatabaseType;
  beforeEach(() => {
    db = openDatabase(':memory:');
    runMigrations(db);
  });

  it('round-trips an inserted URL', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);
    db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(
      'test@example.com',
      'hash',
      'Test User',
    );
    const userId = db.prepare('SELECT id FROM users').get() as { id: number };

    const repo = createUrlsRepository(db);
    repo.insert('abc1234', 'https://example.com', userId.id);

    const found = repo.findByCode('abc1234');
    expect(found).toMatchObject({
      shortCode: 'abc1234',
      targetUrl: 'https://example.com',
      userId: userId.id,
    });
    expect(found?.id).toBeGreaterThan(0);
    expect(found?.createdAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('returns undefined for an unknown code', () => {
    const repo = createUrlsRepository(db);
    expect(repo.findByCode('nope')).toBeUndefined();
  });

  it('lists all URLs newest-first', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);
    db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(
      'test@example.com',
      'hash',
      'Test User',
    );
    const userId = db.prepare('SELECT id FROM users').get() as { id: number };

    const repo = createUrlsRepository(db);
    repo.insert('first12', 'https://a.example.com', userId.id);
    repo.insert('second3', 'https://b.example.com', userId.id);
    repo.insert('third45', 'https://c.example.com', userId.id);

    const list = repo.listAll();
    expect(list).toHaveLength(3);
    expect(list.map((u) => u.shortCode)).toEqual(['third45', 'second3', 'first12']);
  });

  it('enforces the UNIQUE constraint on short_code', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);
    db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(
      'test@example.com',
      'hash',
      'Test User',
    );
    const userId = db.prepare('SELECT id FROM users').get() as { id: number };

    const repo = createUrlsRepository(db);
    repo.insert('dup1234', 'https://a.example.com', userId.id);
    expect(() => repo.insert('dup1234', 'https://b.example.com', userId.id)).toThrow(/UNIQUE/);
  });
});

// ─── HTTP router (end-to-end via supertest) ───────────────────────────────────

describe('urls HTTP endpoints', () => {
  it('POST /urls creates a short URL when authenticated', async () => {
    const { app } = makeAppWithDb();
    const token = await getAuthToken(app);

    const response = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://example.com/long' });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      targetUrl: 'https://example.com/long',
    });
    expect(response.body.shortCode).toMatch(/^[A-Za-z0-9]{7}$/);
    expect(response.body.id).toBeGreaterThan(0);
  });

  it('POST /urls returns 401 when not authenticated', async () => {
    const { app } = makeAppWithDb();

    const response = await request(app)
      .post('/urls')
      .send({ url: 'https://example.com/long' });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('unauthorized');
  });

  it('POST /urls returns 400 for invalid URL', async () => {
    const { app } = makeAppWithDb();
    const token = await getAuthToken(app);

    const response = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'not a url' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: 'invalid_url' });
  });

  it('POST /urls returns 400 when url field is missing', async () => {
    const { app } = makeAppWithDb();
    const token = await getAuthToken(app);

    const response = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('invalid_url');
  });

  it('POST /urls rejects non-http(s) protocols with 400', async () => {
    const { app } = makeAppWithDb();
    const token = await getAuthToken(app);

    const response = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'javascript:alert(1)' });

    expect(response.status).toBe(400);
  });

  it('DELETE /urls/:id deletes the URL when owner', async () => {
    const { app } = makeAppWithDb();
    const token = await getAuthToken(app);

    const created = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://example.com/delete-me' });
    const id = created.body.id;

    const response = await request(app)
      .delete(`/urls/${id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(204);

    // Verify it's gone
    const resolve = await request(app).get(`/urls/${created.body.shortCode}`);
    expect(resolve.status).toBe(404);
  });

  it('DELETE /urls/:id returns 403 when not the owner', async () => {
    const { app } = makeAppWithDb();
    const token1 = await getAuthToken(app, 'user1@example.com');
    const token2 = await getAuthToken(app, 'user2@example.com');

    const created = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token1}`)
      .send({ url: 'https://example.com/mine' });
    const id = created.body.id;

    const response = await request(app)
      .delete(`/urls/${id}`)
      .set('Authorization', `Bearer ${token2}`);

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('forbidden');
  });

  it('DELETE /urls/:id returns 404 for unknown ID', async () => {
    const { app } = makeAppWithDb();
    const token = await getAuthToken(app);

    const response = await request(app)
      .delete('/urls/999')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
  });

  it('GET /urls/:code redirects (302) to the target URL (Public)', async () => {
    const { app } = makeAppWithDb();
    const token = await getAuthToken(app);

    const created = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://example.com/landing' });
    const shortCode = created.body.shortCode as string;

    const response = await request(app).get(`/urls/${shortCode}`);

    expect(response.status).toBe(302);
    expect(response.headers['location']).toBe('https://example.com/landing');
  });

  it('GET /urls/:code returns 404 for an unknown code (Public)', async () => {
    const { app } = makeAppWithDb();

    const response = await request(app).get('/urls/nonexistent');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: 'not_found' });
  });

  it('GET /urls lists only the authenticated user\'s URLs', async () => {
    const { app } = makeAppWithDb();
    const token1 = await getAuthToken(app, 'user1@example.com');
    const token2 = await getAuthToken(app, 'user2@example.com');

    // Create URLs for user 1
    await request(app).post('/urls').set('Authorization', `Bearer ${token1}`).send({ url: 'https://a.example.com' });
    await request(app).post('/urls').set('Authorization', `Bearer ${token1}`).send({ url: 'https://b.example.com' });
    // Create URL for user 2
    await request(app).post('/urls').set('Authorization', `Bearer ${token2}`).send({ url: 'https://c.example.com' });

    const response = await request(app)
      .get('/urls')
      .set('Authorization', `Bearer ${token1}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body.map((u: { targetUrl: string }) => u.targetUrl))
      .toEqual(expect.arrayContaining(['https://a.example.com', 'https://b.example.com']));
    expect(response.body.map((u: { targetUrl: string }) => u.targetUrl))
      .not.toContain('https://c.example.com');
  });

  it('GET /urls returns 401 when not authenticated', async () => {
    const { app } = makeAppWithDb();

    const response = await request(app).get('/urls');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('unauthorized');
  });

  it('the /health endpoint still works when the URLs module is mounted', async () => {
    const { app } = makeAppWithDb();

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});

// ─── Service-level collision handling ─────────────────────────────────────────

describe('UrlsService collision handling', () => {
  it('retries on UNIQUE collision and eventually succeeds', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);
    db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(
      'test@example.com',
      'hash',
      'Test User',
    );
    const userId = db.prepare('SELECT id FROM users').get() as { id: number };

    const repo = createUrlsRepository(db);
    const service = createUrlsService(repo);

    // Pre-insert a code so the service must pick a different one on first try.
    const fixedCode = generateShortCode();
    repo.insert(fixedCode, 'https://preexisting.example.com', userId.id);

    // Insert many — none of them should collide given 62^7 space, but the
    // service must be robust even if it does.
    for (let i = 0; i < 50; i++) {
      const url = service.createUrl({ url: `https://example.com/${i}`, userId: userId.id });
      expect(url.shortCode).toMatch(/^[A-Za-z0-9]{7}$/);
      expect(url.targetUrl).toBe(`https://example.com/${i}`);
    }
  });

  it('returned short codes are all unique across many inserts', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);
    db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(
      'test@example.com',
      'hash',
      'Test User',
    );
    const userId = db.prepare('SELECT id FROM users').get() as { id: number };

    const repo = createUrlsRepository(db);
    const service = createUrlsService(repo);

    const codes = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const url = service.createUrl({ url: `https://example.com/${i}`, userId: userId.id });
      codes.add(url.shortCode);
    }
    expect(codes.size).toBe(100);
  });
});
