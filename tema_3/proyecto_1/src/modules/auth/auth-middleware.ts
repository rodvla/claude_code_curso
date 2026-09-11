import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthService, type AuthUser } from './auth.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function createAuthMiddleware(authService: AuthService, jwtSecret: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'unauthorized',
        message: 'Authentication token is missing or malformed',
      });
    }

    const token = authHeader.slice(7);

    try {
      const decoded = jwt.verify(token, jwtSecret) as { sub: number };
      const user = authService.getUserById(decoded.sub);

      if (!user) {
        return res.status(401).json({
          error: 'unauthorized',
          message: 'User associated with token no longer exists',
        });
      }

      req.user = user;
      next();
    } catch (error) {
      return res.status(401).json({
        error: 'unauthorized',
        message: 'Invalid or expired token',
      });
    }
  };
}
