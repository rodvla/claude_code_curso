/**
 * Centralised application configuration.
 *
 * Reads from `process.env` (no dotenv) and validates at startup. The exported
 * `loadConfig(env)` function takes the env map explicitly so tests stay
 * deterministic — the runtime entry point in `server.ts` just calls it with
 * `process.env`.
 */

export type NodeEnv = 'development' | 'production' | 'test';

export interface AppConfig {
  port: number;
  host: string;
  nodeEnv: NodeEnv;
  dbPath: string;
  jwtSecret: string;
}

export class ConfigError extends Error {
  constructor(public readonly missing: readonly string[]) {
    super(
      `Missing required environment variable(s) in production: ${missing.join(', ')}`,
    );
    this.name = 'ConfigError';
  }
}

/** Keys that must be present (and non-empty) when NODE_ENV === 'production'. */
const REQUIRED_IN_PRODUCTION: readonly string[] = [
  // None yet. Add secrets (e.g. SESSION_SECRET) here when they appear.
];

function readEnv(env: NodeJS.ProcessEnv, key: string): string | undefined {
  // Treat both `undefined` and blank strings as "not set". Centralising this
  // rule keeps parsers from accidentally validating empty values.
  const value = env[key];
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function parsePort(raw: string | undefined, fallback: number): number {
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 65535) {
    throw new Error(`Invalid PORT "${raw}": must be an integer between 0 and 65535`);
  }
  return n;
}

function parseNodeEnv(raw: string | undefined): NodeEnv {
  if (raw === undefined) return 'development';
  const value = raw.toLowerCase();
  if (value === 'development' || value === 'production' || value === 'test') {
    return value;
  }
  throw new Error(
    `Invalid NODE_ENV "${raw}": expected one of "development", "production", "test"`,
  );
}

function parseDbPath(raw: string | undefined, fallback: string): string {
  if (raw === undefined || raw.trim().length === 0) return fallback;
  return raw;
}

/**
 * Build a config loader that enforces the supplied `requiredInProduction`
 * list. The exported `loadConfig` is `buildLoadConfig()` with the module's
 * default requirements — tests call `buildLoadConfig` directly to exercise
 * the production-required branch without mutating module state.
 */
export function buildLoadConfig(
  requiredInProduction: readonly string[] = REQUIRED_IN_PRODUCTION,
): (env?: NodeJS.ProcessEnv) => AppConfig {
  return function load(env: NodeJS.ProcessEnv = process.env): AppConfig {
    const nodeEnv = parseNodeEnv(readEnv(env, 'NODE_ENV'));

    if (nodeEnv === 'production') {
      const missing = requiredInProduction.filter((key) => readEnv(env, key) === undefined);
      if (missing.length > 0) {
        throw new ConfigError(missing);
      }
    }

    return {
      port: parsePort(readEnv(env, 'PORT'), 3000),
      host: readEnv(env, 'HOST') ?? '127.0.0.1',
      nodeEnv,
      dbPath: parseDbPath(readEnv(env, 'DB_PATH'), 'snap.db'),
      jwtSecret: readEnv(env, 'JWT_SECRET') ?? 'dev-secret-key-change-me-in-production',
    };
  };
}

/** Default loader — used by `server.ts` at runtime. */
export const loadConfig = buildLoadConfig();
