import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Database } from 'better-sqlite3';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
}

export class AuthService {
  constructor(private db: Database, private jwtSecret: string) {}

  async register(email: string, password: string, name: string): Promise<string> {
    const normalizedEmail = email.toLowerCase().trim();
    const passwordHash = bcrypt.hashSync(password, 10);

    try {
      const info = this.db.prepare(
        'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)'
      ).run(normalizedEmail, passwordHash, name);

      const userId = Number(info.lastInsertRowid);
      if (isNaN(userId)) {
        throw new Error('Failed to retrieve a valid user ID');
      }
      return this.generateToken(userId);
    } catch (error: any) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error('Email already registered');
      }
      throw error;
    }
  }

  async login(email: string, password: string): Promise<string> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = this.db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail) as any;

    if (!user) {
      throw new Error('Invalid email or password');
    }

    const isPasswordValid = bcrypt.compareSync(password, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    return this.generateToken(user.id);
  }

  getUserByEmail(email: string): AuthUser | null {
    const normalizedEmail = email.toLowerCase().trim();
    const user = this.db.prepare('SELECT id, email, name FROM users WHERE email = ?').get(normalizedEmail) as any;
    return user ? { id: user.id, email: user.email, name: user.name } : null;
  }

  getUserById(id: number): AuthUser | null {
    const user = this.db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(id) as any;
    return user ? { id: user.id, email: user.email, name: user.name } : null;
  }

  private generateToken(userId: number): string {
    return jwt.sign({ sub: userId }, this.jwtSecret, { expiresIn: '24h' });
  }
}
