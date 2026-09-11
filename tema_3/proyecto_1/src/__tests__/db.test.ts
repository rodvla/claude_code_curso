import { describe, it, expect } from 'vitest';
import { openDatabase, runMigrations } from '../db/index.js';

describe('runMigrations', () => {
  it('creates the urls table on a fresh database', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);

    const tables = db
      .prepare<[]>("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as { name: string }[];

    expect(tables.map((t) => t.name)).toContain('urls');
  });

  it('is idempotent — running migrations twice does not error', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);
    expect(() => runMigrations(db)).not.toThrow();
  });

  it('creates the expected columns with the expected types', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);

    const cols = db.prepare<[]>("PRAGMA table_info('urls')").all() as {
      name: string;
      type: string;
      notnull: number;
      pk: number;
    }[];

    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    // SQLite reports `notnull=0` for INTEGER PRIMARY KEY even though the PK
    // constraint implies NOT NULL — so for `id` we only check type and pk.
    expect(byName['id']).toMatchObject({ type: 'INTEGER', pk: 1 });
    expect(byName['short_code']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['target_url']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['user_id']).toMatchObject({ type: 'INTEGER', notnull: 1 });
    expect(byName['created_at']).toMatchObject({ type: 'TEXT', notnull: 1 });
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

    db.prepare('INSERT INTO urls (short_code, target_url, user_id) VALUES (?, ?, ?)').run(
      'abc1234',
      'https://a.example.com',
      userId.id,
    );
    expect(() =>
      db.prepare('INSERT INTO urls (short_code, target_url, user_id) VALUES (?, ?, ?)').run(
        'abc1234',
        'https://b.example.com',
        userId.id,
      ),
    ).toThrow(/UNIQUE/);
  });

  it('created_at is auto-populated with the current time', () => {
    const db = openDatabase(':memory:');
    runMigrations(db);

    db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(
      'test@example.com',
      'hash',
      'Test User',
    );
    const userId = db.prepare('SELECT id FROM users').get() as { id: number };

    db.prepare('INSERT INTO urls (short_code, target_url, user_id) VALUES (?, ?, ?)').run(
      'xyz7890',
      'https://example.com',
      userId.id,
    );

    const row = db
      .prepare<[]>('SELECT created_at FROM urls WHERE short_code = ?')
      .get('xyz7890') as { created_at: string };

    expect(row.created_at).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });
});
