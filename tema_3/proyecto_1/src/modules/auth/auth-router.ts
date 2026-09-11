import { Router, type Request, type Response } from 'express';
import { AuthService } from './auth.js';
import { UrlsService } from '../urls/urls.js';
import { createAuthMiddleware, type AuthenticatedRequest } from './auth-middleware.js';

export function createAuthRouter(authService: AuthService, urlsService: UrlsService): Router {
  const router = Router();
  const authMiddleware = createAuthMiddleware(authService, process.env.JWT_SECRET || 'dev-secret-key-change-me-in-production');

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  router.post('/register', async (req: Request, res: Response) => {
    const { email, password, name } = req.body;

    if (!email || !validateEmail(email)) {
      return res.status(400).json({ error: 'invalid_email', message: 'A valid email is required' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'password_too_short', message: 'Password must be at least 8 characters long' });
    }

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'invalid_name', message: 'Name is required' });
    }

    try {
      const token = await authService.register(email, password, name);
      const user = authService.getUserByEmail(email);

      res.status(201).json({
        token,
        user,
      });
    } catch (error: any) {
      if (error.message === 'Email already registered') {
        return res.status(409).json({ error: 'email_exists', message: error.message });
      }
      throw error;
    }
  });

  router.post('/login', async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !validateEmail(email)) {
      return res.status(400).json({ error: 'invalid_email', message: 'A valid email is required' });
    }

    if (!password) {
      return res.status(400).json({ error: 'missing_password', message: 'Password is required' });
    }

    try {
      const token = await authService.login(email, password);
      const user = authService.getUserByEmail(email);

      res.status(200).json({
        token,
        user,
      });
    } catch (error: any) {
      if (error.message === 'Invalid email or password') {
        return res.status(401).json({ error: 'unauthorized', message: error.message });
      }
      throw error;
    }
  });

  router.get('/dashboard', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'unauthorized', message: 'User not authenticated' });
    }

    const stats = urlsService.getUserDashboardStats(userId);
    res.status(200).json(stats);
  });

  return router;
}
