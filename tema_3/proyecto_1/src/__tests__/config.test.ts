import { describe, it, expect } from 'vitest';
import { loadConfig, buildLoadConfig, ConfigError } from '../config.js';

describe('loadConfig — defaults', () => {
  it('returns sensible defaults when no env vars are set', () => {
    const config = loadConfig({});

    expect(config).toEqual({
      port: 3000,
      host: '127.0.0.1',
      nodeEnv: 'development',
      dbPath: 'snap.db',
      jwtSecret: 'dev-secret-key-change-me-in-production',
    });
  });

  it('accepts the literal "3000" string from env as the port', () => {
    const config = loadConfig({ PORT: '3000' });

    expect(config.port).toBe(3000);
  });
});

describe('loadConfig — env overrides', () => {
  it('parses PORT as a number', () => {
    const config = loadConfig({ PORT: '8080' });

    expect(config.port).toBe(8080);
  });

  it('parses NODE_ENV case-insensitively', () => {
    const config = loadConfig({ NODE_ENV: 'PRODUCTION' });

    expect(config.nodeEnv).toBe('production');
  });

  it('uses DB_PATH when provided', () => {
    const config = loadConfig({ DB_PATH: '/var/data/snap.db' });

    expect(config.dbPath).toBe('/var/data/snap.db');
  });

  it('falls back to default when DB_PATH is whitespace', () => {
    const config = loadConfig({ DB_PATH: '   ' });

    expect(config.dbPath).toBe('snap.db');
  });

  it('uses HOST when provided', () => {
    const config = loadConfig({ HOST: '0.0.0.0' });

    expect(config.host).toBe('0.0.0.0');
  });
});

describe('loadConfig — validation', () => {
  it('rejects non-numeric PORT', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow(/Invalid PORT/);
  });

  it('rejects out-of-range PORT', () => {
    expect(() => loadConfig({ PORT: '70000' })).toThrow(/Invalid PORT/);
    expect(() => loadConfig({ PORT: '-1' })).toThrow(/Invalid PORT/);
  });

  it('rejects unknown NODE_ENV', () => {
    expect(() => loadConfig({ NODE_ENV: 'staging' })).toThrow(/Invalid NODE_ENV/);
  });

  it('treats empty string env vars as missing (uses defaults)', () => {
    const config = loadConfig({ PORT: '', NODE_ENV: '', DB_PATH: '', HOST: '' });

    expect(config).toEqual({
      port: 3000,
      host: '127.0.0.1',
      nodeEnv: 'development',
      dbPath: 'snap.db',
      jwtSecret: 'dev-secret-key-change-me-in-production',
    });
  });
});

describe('loadConfig — production requirements', () => {
  it('does not throw in production when the required list is empty', () => {
    const config = loadConfig({ NODE_ENV: 'production' });

    expect(config.nodeEnv).toBe('production');
    expect(config.port).toBe(3000);
    expect(config.dbPath).toBe('snap.db');
  });

  it('throws ConfigError when a required-in-production variable is missing', () => {
    const load = buildLoadConfig(['SESSION_SECRET']);

    expect(() => load({ NODE_ENV: 'production' })).toThrow(ConfigError);

    try {
      load({ NODE_ENV: 'production' });
    } catch (err) {
      expect(err).toBeInstanceOf(ConfigError);
      expect((err as ConfigError).missing).toEqual(['SESSION_SECRET']);
      expect((err as ConfigError).message).toContain('SESSION_SECRET');
    }
  });

  it('does not enforce required vars outside production', () => {
    const load = buildLoadConfig(['SESSION_SECRET']);

    // Same env, same required list — but development must not throw.
    expect(() => load({ NODE_ENV: 'development' })).not.toThrow();
    expect(() => load({ NODE_ENV: 'test' })).not.toThrow();
  });

  it('passes when the required variable is present in production', () => {
    const load = buildLoadConfig(['SESSION_SECRET']);

    const config = load({ NODE_ENV: 'production', SESSION_SECRET: 'a'.repeat(32) });

    expect(config.nodeEnv).toBe('production');
  });

  it('reports every missing required variable, not just the first', () => {
    const load = buildLoadConfig(['SESSION_SECRET', 'DATABASE_URL']);

    try {
      load({ NODE_ENV: 'production' });
    } catch (err) {
      expect(err).toBeInstanceOf(ConfigError);
      const missing = (err as ConfigError).missing;
      expect(missing).toContain('SESSION_SECRET');
      expect(missing).toContain('DATABASE_URL');
      expect(missing).toHaveLength(2);
    }
  });

  it('treats whitespace-only values as missing in production', () => {
    const load = buildLoadConfig(['SESSION_SECRET']);

    expect(() => load({ NODE_ENV: 'production', SESSION_SECRET: '   ' })).toThrow(ConfigError);
  });
});
