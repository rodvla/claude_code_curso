import { describe, it, expect, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthService } from './auth.js';
import { createAuthMiddleware, type AuthenticatedRequest } from './auth-middleware.js';
import { openDatabase, runMigrations } from '../../db/index.js';

describe('AuthMiddleware', () => {
  let authService: AuthService;
  let db: any;
  let jwtSecret: string;
  let middleware: any;

  const mockResponse = () => {
    const res: any = {};
    res.status = (code: number) => {
      res.statusCode = code;
      return res;
    };
    res.json = (body: any) => {
      res.body = body;
      return res;
    };
    return res;
  };

  const mockNext = () => {
    return function (err?: any) {
      if (err) throw err;
      // In a real app, this calls the next middleware
    };
  };

  beforeEach(() => {
    jwtSecret = 'test-secret';
    db = openDatabase(':memory:');
    runMigrations(db);
    authService = new AuthService(db, jwtSecret);
    middleware = createAuthMiddleware(authService, jwtSecret);
  });

  it('should allow request with valid token', async () => {
    // Create a user and a token
    await authService.register('test@example.com', 'password123', 'Test User');
    const user = authService.getUserByEmail('test@example.com')!;
    const token = jwt.sign({ sub: user.id }, jwtSecret);

    const req = {
      headers: {
        authorization: `Bearer ${token}`,
      },
    } as AuthenticatedRequest;
    const res = mockResponse();
    const next = mockNext();

    middleware(req, res, next);

    expect(req.user).toBeDefined();
    expect(req.user?.id).toBe(user.id);
    expect(res.statusCode).toBeUndefined();
  });

  it('should return 401 if token is missing', () => {
    const req = {
      headers: {},
    } as AuthenticatedRequest;
    const res = mockResponse();
    const next = mockNext();

    middleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('unauthorized');
  });

  it('should return 401 if token is malformed', () => {
    const req = {
      headers: {
        authorization: 'NotBearer token',
      },
    } as AuthenticatedRequest;
    const res = mockResponse();
    const next = mockNext();

    middleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('unauthorized');
  });

  it('should return 401 if token is invalid', () => {
    const req = {
      headers: {
        authorization: 'Bearer invalid-token',
      },
    } as AuthenticatedRequest;
    const res = mockResponse();
    const next = mockNext();

    middleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('unauthorized');
  });

  it('should return 401 if token is expired', () => {
    const token = jwt.sign({ sub: 1 }, jwtSecret, { expiresIn: '-1s' });

    const req = {
      headers: {
        authorization: `Bearer ${token}`,
      },
    } as AuthenticatedRequest;
    const res = mockResponse();
    const next = mockNext();

    middleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('unauthorized');
  });

  it('should return 401 if user associated with token does not exist', async () => {
    const token = jwt.sign({ sub: 999 }, jwtSecret);

    const req = {
      headers: {
        authorization: `Bearer ${token}`,
      },
    } as AuthenticatedRequest;
    const res = mockResponse();
    const next = mockNext();

    middleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe('User associated with token no longer exists');
  });
});
