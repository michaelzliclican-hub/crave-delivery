import express from 'express';
import cors from 'cors';
import type Database from 'better-sqlite3';
import type { RealtimeHub } from './realtime/socket.js';
import { createAuthRouter } from './routes/auth.js';
import { createRestaurantsRouter } from './routes/restaurants.js';
import { createOrdersRouter } from './routes/orders.js';
import { createPartnerRouter } from './routes/partner.js';
import { createRiderRouter } from './routes/rider.js';

export function createApp(db: Database.Database, realtime: RealtimeHub) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'crave-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/restaurants', createRestaurantsRouter(db));
  app.use('/api/orders', createOrdersRouter(db, realtime));
  app.use('/api/partner', createPartnerRouter(db, realtime));
  app.use('/api/rider', createRiderRouter(db, realtime));

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled API error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
