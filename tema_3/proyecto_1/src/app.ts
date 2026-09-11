import express, { type Application, type NextFunction, type Request, type Response } from 'express';
import type { Database as DatabaseType } from 'better-sqlite3';
import { createUrlsRepository, createUrlsRouter, createUrlsService } from './modules/urls/urls.js';
import { AuthService } from './modules/auth/auth.js';
import { createAuthRouter } from './modules/auth/auth-router.js';
import { createAuthMiddleware } from './modules/auth/auth-middleware.js';

export interface CreateAppOptions {
  /**
   * Override `process.env['NODE_ENV']` for the app instance. Useful in tests
   * where mutating global env would leak between cases.
   */
  nodeEnv?: string;

  /**
   * Secret used for signing and verifying JWTs.
   */
  jwtSecret?: string;

  /**
   * Optional hook invoked AFTER the base routes (`/health`) are registered
   * but BEFORE the domain routers and the 404 catch-all are attached.
   *
   * Lets future domain modules mount their own routers without touching the
   * middleware chain — and lets tests inject routes that exercise the error
   * handler.
   */
  setup?: (app: Application) => void;

  /**
   * Sink for request log lines. Defaults to `console.log`. Tests inject a
   * capture function so assertions don't pollute the test runner output.
   */
  logger?: (line: string) => void;

  /**
   * Optional SQLite connection. When provided, the URLs module is wired up
   * automatically at `/urls`. When omitted, `createApp` stays DB-free — useful
   * for tests that only care about /health, the logger, or the error handlers.
   */
  db?: DatabaseType;
}

/**
 * Build the Express application.
 *
 * Middleware order (do not reorder):
 *   1. request logger          ← records METHOD /path → status (Nms)
 *   2. body parsers
 *   3. base routes (/health)
 *   4. caller-supplied `setup` hook (future cross-cutting concerns)
 *   5. domain routers           ← /urls when `db` is provided
 *   6. 404 catch-all
 *   7. global error handler
 */
export function createApp(options: CreateAppOptions = {}): Application {
  const app = express();
  const isProduction = (options.nodeEnv ?? process.env['NODE_ENV']) === 'production';
  const log = options.logger ?? ((line: string): void => {
    // eslint-disable-next-line no-console
    console.log(line);
  });

  app.use(createRequestLogger(log));

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  if (options.setup) {
    options.setup(app);
  }

  // Domain routers. Adding a new module: drop a `createXxxRouter` factory into
  // `src/modules/xxx/` and mount it here when its dependencies are available.
  if (options.db) {
    const urlsRepo = createUrlsRepository(options.db);
    const urlsService = createUrlsService(urlsRepo);

    const authService = new AuthService(options.db, options.jwtSecret ?? 'dev-secret-key-change-me-in-production');
    const authMiddleware = createAuthMiddleware(authService, options.jwtSecret ?? 'dev-secret-key-change-me-in-production');

    // Redirects for short URLs: /s/:code
    app.get('/s/:code', (req, res, next) => {
      try {
        const code = req.params.code;
        const url = urlsService.resolveShortCode(code);
        urlsService.recordClick(url.id, req.ip, req.get('user-agent'), req.get('referer'));
        res.redirect(302, url.targetUrl);
      } catch (err) {
        next(err);
      }
    });

    app.use('/urls', createUrlsRouter(urlsService, authMiddleware));
    app.use('/auth', createAuthRouter(authService, urlsService));
  }


  // 404 catch-all — must come after every registered route.
  app.use((req: Request, res: Response, _next: NextFunction) => {
    res.status(404).json({
      error: 'not_found',
      message: `Route ${req.method} ${req.originalUrl} does not exist`,
    });
  });

  // Global error handler — Express recognizes it by its 4-argument signature.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const body: { error: string; message: string; details?: string } = {
      error: 'internal_error',
      message: 'Internal server error',
    };

    if (!isProduction) {
      body.details = err instanceof Error ? err.message : String(err);
    }

    // eslint-disable-next-line no-console
    console.error('[snap] unhandled error:', err);

    res.status(500).json(body);
  });

  return app;
}

/**
 * Request logging middleware. Emits a single line per request:
 *   `METHOD /path → STATUS (Nms)`
 *
 * Uses `process.hrtime.bigint()` (monotonic nanoseconds) to measure elapsed
 * time without being skewed by system clock changes. The line is emitted on
 * `response.finish`; if the connection closes before the response finishes
 * (client abort), a second line is emitted with `STATUS 0 (Nms aborted)` so
 * we never silently drop a request.
 *
 * Deliberately never reads `req.body` — bodies can contain secrets.
 */
export function createRequestLogger(log: (line: string) => void = console.log) {
  return function requestLogger(req: Request, res: Response, next: NextFunction): void {
    const start = process.hrtime.bigint();
    let logged = false;

    const emit = (status: number, suffix: string): void => {
      if (logged) return;
      logged = true;
      const elapsedNs = process.hrtime.bigint() - start;
      const ms = Number(elapsedNs / 1_000_000n);
      log(`${req.method} ${req.originalUrl} → ${status} (${ms}ms${suffix})`);
    };

    res.on('finish', () => emit(res.statusCode, ''));
    res.on('close', () => {
      // Only relevant when the response never finished.
      if (!res.writableEnded) emit(0, ' aborted');
    });

    next();
  };
}
