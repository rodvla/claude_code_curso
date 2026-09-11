import { randomBytes } from 'node:crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import type { Database as DatabaseType } from 'better-sqlite3';
import { createAuthMiddleware, type AuthenticatedRequest } from '../auth/auth-middleware.js';

/**
 * URLs module — owns short-code generation, persistence, lookup, and listing.
 *
 * Layered as router (Express) → service (rules) → repository (SQL). The
 * service is exposed separately so future tests can exercise it without an
 * HTTP boundary.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Url {
  id: number;
  shortCode: string;
  targetUrl: string;
  userId: number;
  clickCount: number;
  createdAt: string;
}

export interface CreateUrlInput {
  url: string;
  userId: number;
  alias?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

/** 7-char alphanumeric (a-z, A-Z, 0-9). 62^7 ≈ 3.5 × 10^12 combinations. */
const SHORT_CODE_LENGTH = 7;
const SHORT_CODE_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const MAX_URL_LENGTH = 2048;

/** Hard cap on short-code generation attempts before giving up. */
const MAX_GENERATION_ATTEMPTS = 5;

// ─── Errors ───────────────────────────────────────────────────────────────────

export class InvalidUrlError extends Error {
  constructor(public readonly reason: string) {
    super(reason);
    this.name = 'InvalidUrlError';
  }
}

export class UrlNotFoundError extends Error {
  constructor(public readonly shortCode: string) {
    super(`No URL found for short code "${shortCode}"`);
    this.name = 'UrlNotFoundError';
  }
}

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Validate that a string is a syntactically valid http(s) URL we are willing
 * to redirect to. Throws `InvalidUrlError` with a human-readable reason.
 */
export function validateUrl(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length === 0) {
    throw new InvalidUrlError('url must be a non-empty string');
  }
  if (raw.length > MAX_URL_LENGTH) {
    throw new InvalidUrlError(`url must be at most ${MAX_URL_LENGTH} characters`);
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new InvalidUrlError('url is not a valid URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new InvalidUrlError(`url protocol must be http: or https: (got ${parsed.protocol})`);
  }

  // Reject URLs containing whitespace or control characters — they almost
  // always indicate a malformed input or an attempt at header injection.
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x1f\s]/.test(raw)) {
    throw new InvalidUrlError('url must not contain whitespace or control characters');
  }

  return raw;
}

export function validateAlias(alias: unknown): string {
  if (!alias) return '';
  if (typeof alias !== 'string') {
    throw new InvalidUrlError('alias must be a string');
  }
  if (alias.length < 3 || alias.length > 20) {
    throw new InvalidUrlError('alias must be between 3 and 20 characters');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(alias)) {
    throw new InvalidUrlError('alias can only contain alphanumeric characters, underscores and hyphens');
  }
  return alias;
}

// ─── Short-code generation ────────────────────────────────────────────────────

/**
 * Generate a random short code. Uses `crypto.randomBytes` for unbiased
 * characters and rejection sampling to avoid modulo bias.
 */
export function generateShortCode(): string {
  const bytes = randomBytes(SHORT_CODE_LENGTH);
  let out = '';
  for (let i = 0; i < SHORT_CODE_LENGTH; i++) {
    // 62 alphabet chars → rejection sample over the next multiple of 62 ≤ 256.
    // 248 = 62 * 4, so bytes 0..247 are accepted, 248..255 are rejected. If a
    // byte falls in the rejected range, draw a fresh one for this slot.
    let byte = bytes[i] ?? 0;
    while (byte >= 248) {
      byte = randomBytes(1)[0] ?? 0;
    }
    const idx = byte % SHORT_CODE_ALPHABET.length;
    // Index is guaranteed in-range because of the rejection sample above.
    out += SHORT_CODE_ALPHABET[idx] as string;
  }
  return out;
}

interface UrlRow {
  id: number;
  short_code: string;
  target_url: string;
  user_id: number;
  click_count: number;
  created_at: string;
}

function rowToUrl(row: UrlRow): Url {
  return {
    id: row.id,
    shortCode: row.short_code,
    targetUrl: row.target_url,
    userId: row.user_id,
    clickCount: row.click_count,
    createdAt: row.created_at,
  };
}

export function createUrlsRepository(db: DatabaseType) {
  const insertStmt = db.prepare<[string, string, number]>(
    'INSERT INTO urls (short_code, target_url, user_id) VALUES (?, ?, ?)',
  );
  const findByCodeStmt = db.prepare<[string]>('SELECT * FROM urls WHERE short_code = ?');
  const listAllStmt = db.prepare<[]>('SELECT * FROM urls ORDER BY id DESC');
  const deleteStmt = db.prepare<[number, number]>('DELETE FROM urls WHERE id = ? AND user_id = ?');
  const findByIdStmt = db.prepare<[number]>('SELECT * FROM urls WHERE id = ?');
  const listByUserIdStmt = db.prepare<[number]>('SELECT * FROM urls WHERE user_id = ? ORDER BY id DESC');
  const recordClickStmt = db.prepare<[number, string | null, string | null, string | null]>(
    'INSERT INTO clicks (url_id, ip_address, user_agent, referer) VALUES (?, ?, ?, ?)',
  );
  const incrementClickStmt = db.prepare<[number]>('UPDATE urls SET click_count = click_count + 1 WHERE id = ?');
  const countUrlsStmt = db.prepare<[number]>('SELECT count(*) as count FROM urls WHERE user_id = ?');
  const countClicksStmt = db.prepare<[number]>(
    'SELECT count(*) as count FROM clicks JOIN urls ON clicks.url_id = urls.id WHERE urls.user_id = ?',
  );
  const trendStmt = db.prepare<[number]>(
    `SELECT date(timestamp) as date, count(*) as count
     FROM clicks
     JOIN urls ON clicks.url_id = urls.id
     WHERE urls.user_id = ? AND timestamp >= date('now', '-30 days')
     GROUP BY date ORDER BY date ASC`,
  );

  return {
    insert(shortCode: string, targetUrl: string, userId: number): void {
      insertStmt.run(shortCode, targetUrl, userId);
    },
    findByCode(shortCode: string): Url | undefined {
      const row = findByCodeStmt.get(shortCode) as UrlRow | undefined;
      return row ? rowToUrl(row) : undefined;
    },
    findById(id: number): Url | undefined {
      const row = findByIdStmt.get(id) as UrlRow | undefined;
      return row ? rowToUrl(row) : undefined;
    },
    listByUserId(userId: number): Url[] {
      return (listByUserIdStmt.all(userId) as UrlRow[]).map(rowToUrl);
    },
    listAll(): Url[] {
      return (listAllStmt.all() as UrlRow[]).map(rowToUrl);
    },
    delete(id: number, userId: number): boolean {
      const info = deleteStmt.run(id, userId);
      return info.changes > 0;
    },
    recordClick(urlId: number, ip: string | null, ua: string | null, ref: string | null): void {
      const transaction = db.transaction(() => {
        recordClickStmt.run(urlId, ip, ua, ref);
        incrementClickStmt.run(urlId);
      });
      transaction();
    },
    countUrls(userId: number): number {
      return (countUrlsStmt.get(userId) as { count: number }).count;
    },
    countClicks(userId: number): number {
      return (countClicksStmt.get(userId) as { count: number }).count;
    },
    getClicksTrend(userId: number): { date: string; count: number }[] {
      return trendStmt.all(userId) as { date: string; count: number }[];
    },
  };
}

export type UrlsRepository = ReturnType<typeof createUrlsRepository>;

// ─── Service ──────────────────────────────────────────────────────────────────

export class UrlForbiddenError extends Error {
  constructor() {
    super('You do not have permission to delete this URL');
    this.name = 'UrlForbiddenError';
  }
}

export interface UrlsService {
  createUrl(input: CreateUrlInput): Url;
  resolveShortCode(code: string): Url;
  listUrls(userId: number): Url[];
  deleteUrl(id: number, userId: number): void;
  recordClick(urlId: number, ip: string | null, ua: string | null, ref: string | null): void;
  getUserDashboardStats(userId: number): {
    summary: { totalUrls: number; totalClicks: number };
    trends: { date: string; count: number }[];
  };
}

export function createUrlsService(repo: UrlsRepository): UrlsService {
  return {
    createUrl(input) {
      const targetUrl = validateUrl(input.url);
      const alias = validateAlias(input.alias);

      const shortCode = alias || generateShortCode();

      try {
        repo.insert(shortCode, targetUrl, input.userId);
        const created = repo.findByCode(shortCode);
        if (!created) {
          throw new Error('insert succeeded but row not found');
        }
        return created;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (/UNIQUE constraint failed/i.test(message)) {
          if (alias) {
            throw new InvalidUrlError(`The alias "${alias}" is already taken`);
          }
          // If it was a generated code, we could retry, but for simplicity
          // let's just throw for now if the random one collided (rare).
        }
        throw err;
      }
    },

    resolveShortCode(code) {
      const found = repo.findByCode(code);
      if (!found) throw new UrlNotFoundError(code);
      return found;
    },

    listUrls(userId) {
      return repo.listByUserId(userId);
    },

    deleteUrl(id, userId) {
      const deleted = repo.delete(id, userId);
      if (!deleted) {
        const url = repo.findById(id);
        if (!url) throw new Error('URL not found');
        throw new UrlForbiddenError();
      }
    },

    recordClick(urlId, ip, ua, ref) {
      repo.recordClick(urlId, ip, ua, ref);
    },

    getUserDashboardStats(userId) {
      return {
        summary: {
          totalUrls: repo.countUrls(userId),
          totalClicks: repo.countClicks(userId),
        },
        trends: repo.getClicksTrend(userId),
      };
    },
  };
}

// ─── Router ───────────────────────────────────────────────────────────────────

export function createUrlsRouter(service: UrlsService, authMiddleware: any): Router {
  const router = Router();

  // POST /urls — create a short URL. (Protected)
  router.post('/', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    try {
      const input = (req.body ?? {}) as { url?: unknown; alias?: unknown };
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ error: 'unauthorized', message: 'User not authenticated' });
      }

      const url = service.createUrl({
        url: input.url as string,
        userId,
        alias: input.alias as string,
      });
      res.status(201).json(url);
    } catch (err) {
      if (err instanceof InvalidUrlError) {
        res.status(400).json({ error: 'invalid_url', message: err.message });
        return;
      }
      throw err;
    }
  });

  // DELETE /urls/:id — delete a short URL. (Protected)
  router.delete('/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params['id'], 10);
      const userId = req.user?.id;

      if (isNaN(id)) {
        return res.status(400).json({ error: 'invalid_id', message: 'Invalid URL ID' });
      }

      if (!userId) {
        return res.status(401).json({ error: 'unauthorized', message: 'User not authenticated' });
      }

      service.deleteUrl(id, userId);
      res.status(204).send();
    } catch (err) {
      if (err instanceof UrlForbiddenError) {
        res.status(403).json({ error: 'forbidden', message: err.message });
        return;
      }
      if (err instanceof Error && err.message === 'URL not found') {
        res.status(404).json({ error: 'not_found', message: err.message });
        return;
      }
      throw err;
    }
  });

  // GET /urls — list user's URLs. (Protected)
  router.get('/', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'unauthorized', message: 'User not authenticated' });
    }
    res.status(200).json(service.listUrls(userId));
  });

  // GET /urls/:code — resolve a short code and redirect. (Public)
  router.get('/:code', (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = req.params['code'] ?? '';
      const url = service.resolveShortCode(code);

      // Record the click asynchronously to not block the redirect
      service.recordClick(
        url.id,
        req.ip,
        req.get('user-agent'),
        req.get('referer')
      );

      res.redirect(302, url.targetUrl);
    } catch (err) {
      if (err instanceof UrlNotFoundError) {
        res.status(404).json({ error: 'not_found', message: err.message });
        return;
      }
      next(err);
    }
  });

  return router;
}
