import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import {
  createAuthMiddleware,
  signToken,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import type { UserRole } from '../types.js';

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['customer', 'restaurant', 'rider']).default('customer'),
  phone: z.string().min(6).max(30).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export function createAuthRouter(db: Database.Database): Router {
  const router = Router();
  const { requireAuth } = createAuthMiddleware(db);

  router.post('/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid registration data', details: parsed.error.flatten() });
      return;
    }

    const { name, email, password, role, phone } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, phone, is_online)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(name.trim(), normalizedEmail, passwordHash, role, phone || '+63 917 555 0199', role === 'rider' ? 1 : 0);

    const id = Number(result.lastInsertRowid);
    const user = {
      id,
      name: name.trim(),
      email: normalizedEmail,
      role: role as UserRole,
      phone: phone || '+63 917 555 0199',
      isOnline: role === 'rider',
    };

    const token = signToken(user);
    res.status(201).json({ token, user });
  });

  router.post('/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const normalizedEmail = parsed.data.email.toLowerCase().trim();
    const row = db
      .prepare('SELECT id, name, email, password_hash, role, phone, is_online FROM users WHERE email = ?')
      .get(normalizedEmail) as
      | {
          id: number;
          name: string;
          email: string;
          password_hash: string;
          role: UserRole;
          phone: string;
          is_online: number;
        }
      | undefined;

    if (!row || !bcrypt.compareSync(parsed.data.password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      phone: row.phone,
      isOnline: Boolean(row.is_online),
    };

    const token = signToken(user);
    res.json({ token, user });
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  return router;
}
