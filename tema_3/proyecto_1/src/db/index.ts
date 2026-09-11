import Database, { type Database as DatabaseType } from 'better-sqlite3';

/**
 * Open a better-sqlite3 connection at the given path. Use `:memory:` for tests.
 * WAL is enabled by default for file-backed databases — it gives much better
 * concurrent-read behaviour and crash safety, with no extra cost for our use.
 */
export function openDatabase(path: string): DatabaseType {
  const db = new Database(path);
  if (path !== ':memory:') {
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

/**
 * Apply schema migrations. Idempotent: safe to call on every startup. New
 * tables and columns should be appended here as the project grows.
 */
export function runMigrations(db: DatabaseType): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS urls (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      short_code  TEXT NOT NULL UNIQUE,
      target_url  TEXT NOT NULL,
      user_id     INTEGER NOT NULL,
      click_count INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_urls_short_code ON urls(short_code);
    CREATE INDEX IF NOT EXISTS idx_urls_user_id ON urls(user_id);

    CREATE TABLE IF NOT EXISTS users (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      email           TEXT NOT NULL UNIQUE,
      password_hash   TEXT NOT NULL,
      name            TEXT NOT NULL,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

    CREATE TABLE IF NOT EXISTS clicks (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      url_id      INTEGER NOT NULL,
      timestamp   TEXT NOT NULL DEFAULT (datetime('now')),
      ip_address  TEXT,
      user_agent  TEXT,
      referer     TEXT,
      FOREIGN KEY (url_id) REFERENCES urls(id)
    );

    CREATE INDEX IF NOT EXISTS idx_clicks_url_id ON clicks(url_id);
    CREATE INDEX IF NOT EXISTS idx_clicks_timestamp ON clicks(timestamp);
  `);
}
