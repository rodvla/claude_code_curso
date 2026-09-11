import { describe, it, expect, beforeEach } from 'vitest';
import { openDatabase, runMigrations } from '../../db/index.js';
import { AuthService } from './auth.js';

describe('AuthService', () => {
  let authService: AuthService;
  let db: any;

  beforeEach(() => {
    db = openDatabase(':memory:');
    runMigrations(db);
    authService = new AuthService(db, 'test-secret');
  });

  it('should register a user successfully', async () => {
    const token = await authService.register('test@example.com', 'password123', 'Test User');
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
  });

  it('should fail when registering a duplicate email', async () => {
    await authService.register('test@example.com', 'password123', 'Test User');
    await expect(authService.register('test@example.com', 'otherpass', 'Other User'))
      .rejects.toThrow('Email already registered');
  });

  it('should login successfully with correct credentials', async () => {
    await authService.register('test@example.com', 'password123', 'Test User');
    const token = await authService.login('test@example.com', 'password123');
    expect(token).toBeDefined();
  });

  it('should fail login with incorrect password', async () => {
    await authService.register('test@example.com', 'password123', 'Test User');
    await expect(authService.login('test@example.com', 'wrongpass'))
      .rejects.toThrow('Invalid email or password');
  });

  it('should fail login with non-existent email', async () => {
    await expect(authService.login('nonexistent@example.com', 'password123'))
      .rejects.toThrow('Invalid email or password');
  });

  it('should login successfully with email in different case', async () => {
    await authService.register('test@example.com', 'password123', 'Test User');
    const token = await authService.login('TEST@EXAMPLE.COM', 'password123');
    expect(token).toBeDefined();
  });
});
