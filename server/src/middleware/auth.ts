import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type Database from 'better-sqlite3';
import type { AuthUser, UserRole } from '../types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'crave-dev-secret-metro-manila-2026';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function signToken(user: { id: number; email: string; role: UserRole }): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function createAuthMiddleware(db: Database.Database) {
  function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const token = authHeader.slice(7);
    try {
      const payload = jwt.verify(token, JWT_SECRET) as unknown as { sub: number; role: UserRole };
      const row = db
        .prepare('SELECT id, name, email, role, phone, is_online FROM users WHERE id = ?')
        .get(payload.sub) as
        | {
            id: number;
            name: string;
            email: string;
            role: UserRole;
            phone: string;
            is_online: number;
          }
        | undefined;

      if (!row) {
        res.status(401).json({ error: 'User no longer exists' });
        return;
      }

      req.user = {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        phone: row.phone,
        isOnline: Boolean(row.is_online),
      };
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired token' });
    }
  }

  function requireRole(...roles: UserRole[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }
      if (!roles.includes(req.user.role)) {
        res.status(403).json({ error: `Requires role: ${roles.join(' or ')}` });
        return;
      }
      next();
    };
  }

  return { requireAuth, requireRole };
}
