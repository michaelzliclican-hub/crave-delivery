import { Router } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { createAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { getHydratedOrder, haversineKm } from '../db/queries.js';
import type { RealtimeHub } from '../realtime/socket.js';

const availabilitySchema = z.object({
  isOnline: z.boolean(),
});

const riderStatusSchema = z.object({
  status: z.enum(['ARRIVED_AT_RESTAURANT', 'PICKED_UP', 'DELIVERED']),
});

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  progress: z.number().min(0).max(1).optional(),
});

export function createRiderRouter(db: Database.Database, realtime: RealtimeHub): Router {
  const router = Router();
  const { requireAuth, requireRole } = createAuthMiddleware(db);

  router.patch('/availability', requireAuth, requireRole('rider'), (req: AuthenticatedRequest, res) => {
    const parsed = availabilitySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'isOnline boolean is required' });
      return;
    }

    db.prepare('UPDATE users SET is_online = ? WHERE id = ?').run(
      parsed.data.isOnline ? 1 : 0,
      req.user!.id
    );

    res.json({ isOnline: parsed.data.isOnline });
  });

  router.get('/dashboard', requireAuth, requireRole('rider'), (req: AuthenticatedRequest, res) => {
    const riderId = req.user!.id;

    // Active delivery assigned to this rider
    const activeRow = db
      .prepare(
        `SELECT id FROM orders
         WHERE rider_id = ? AND status NOT IN ('DELIVERED', 'REJECTED')
         ORDER BY updated_at DESC LIMIT 1`
      )
      .get(riderId) as { id: number } | undefined;

    const activeOrder = activeRow ? getHydratedOrder(db, activeRow.id) : null;

    // Available jobs: accepted/preparing/ready orders with no rider yet
    const availableRows = db
      .prepare(
        `SELECT id FROM orders
         WHERE rider_id IS NULL
           AND status IN ('ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP')
         ORDER BY created_at ASC`
      )
      .all() as Array<{ id: number }>;

    const availableJobs = availableRows
      .map((r) => getHydratedOrder(db, r.id)!)
      .filter(Boolean)
      .map((o) => {
        const distanceKm = haversineKm(
          o.restaurantLat,
          o.restaurantLng,
          o.deliveryLat,
          o.deliveryLng
        );
        const basePayout = Math.max(45, Math.round(o.deliveryFee * 0.85));
        return {
          ...o,
          distanceKm,
          basePayout,
          totalPayout: basePayout + o.tipAmount,
        };
      });

    // Completed deliveries
    const completedRows = db
      .prepare(
        `SELECT id FROM orders
         WHERE rider_id = ? AND status = 'DELIVERED'
         ORDER BY updated_at DESC LIMIT 30`
      )
      .all(riderId) as Array<{ id: number }>;

    const completedOrders = completedRows.map((r) => getHydratedOrder(db, r.id)!).filter(Boolean);

    const totalBaseEarnings = completedOrders.reduce(
      (sum, o) => sum + Math.max(45, Math.round(o.deliveryFee * 0.85)),
      0
    );
    const totalTips = completedOrders.reduce((sum, o) => sum + o.tipAmount, 0);

    const ratingRow = db
      .prepare(
        `SELECT AVG(rider_rating) as avg_rating, COUNT(rider_rating) as cnt
         FROM reviews WHERE rider_id = ? AND rider_rating IS NOT NULL`
      )
      .get(riderId) as { avg_rating: number | null; cnt: number };

    res.json({
      isOnline: req.user!.isOnline,
      activeOrder,
      availableJobs,
      completedOrders,
      earnings: {
        completedCount: completedOrders.length,
        baseEarnings: totalBaseEarnings,
        tips: totalTips,
        totalEarnings: totalBaseEarnings + totalTips,
        averageRating: ratingRow.avg_rating ? Number(ratingRow.avg_rating.toFixed(1)) : 5.0,
        ratingCount: ratingRow.cnt,
      },
    });
  });

  router.post('/orders/:id/claim', requireAuth, requireRole('rider'), (req: AuthenticatedRequest, res) => {
    const orderId = Number(req.params.id);
    const riderId = req.user!.id;

    if (!req.user!.isOnline) {
      res.status(400).json({ error: 'Go Online first to claim a delivery job' });
      return;
    }

    const existingActive = db
      .prepare(
        `SELECT id FROM orders WHERE rider_id = ? AND status NOT IN ('DELIVERED', 'REJECTED')`
      )
      .get(riderId);

    if (existingActive) {
      res.status(400).json({ error: 'Finish your current active delivery before claiming another' });
      return;
    }

    const order = getHydratedOrder(db, orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (order.riderId !== null) {
      res.status(409).json({ error: 'This delivery was already claimed by another rider' });
      return;
    }

    if (!['ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP'].includes(order.status)) {
      res.status(400).json({ error: 'Order is not open for rider pickup yet' });
      return;
    }

    // Start rider slightly offset from restaurant to simulate heading there
    const startLat = Number((order.restaurantLat - 0.0045).toFixed(6));
    const startLng = Number((order.restaurantLng - 0.0045).toFixed(6));

    db.prepare(
      `UPDATE orders
       SET rider_id = ?, status = 'RIDER_ASSIGNED', rider_lat = ?, rider_lng = ?, updated_at = datetime('now')
       WHERE id = ? AND rider_id IS NULL`
    ).run(riderId, startLat, startLng, orderId);

    const updated = getHydratedOrder(db, orderId)!;
    realtime.emitDeliveryClaimed(updated.id, riderId);
    realtime.emitOrderUpdated(updated.id, updated.restaurantId, updated);
    realtime.emitRiderLocation(updated.id, startLat, startLng, 0);

    res.json({ order: updated });
  });

  router.patch('/orders/:id/status', requireAuth, requireRole('rider'), (req: AuthenticatedRequest, res) => {
    const orderId = Number(req.params.id);
    const parsed = riderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid delivery status' });
      return;
    }

    const order = getHydratedOrder(db, orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (order.riderId !== req.user!.id) {
      res.status(403).json({ error: 'This delivery is not assigned to you' });
      return;
    }

    const nextStatus = parsed.data.status;
    let nextLat = order.riderLat;
    let nextLng = order.riderLng;

    if (nextStatus === 'ARRIVED_AT_RESTAURANT') {
      nextLat = order.restaurantLat;
      nextLng = order.restaurantLng;
    } else if (nextStatus === 'PICKED_UP') {
      if (order.kitchenStatus !== 'READY') {
        res.status(400).json({ error: 'Waiting for restaurant to mark order Ready for Pickup' });
        return;
      }
      nextLat = order.restaurantLat;
      nextLng = order.restaurantLng;
    } else if (nextStatus === 'DELIVERED') {
      nextLat = order.deliveryLat;
      nextLng = order.deliveryLng;
    }

    db.prepare(
      `UPDATE orders
       SET status = ?,
           rider_lat = ?,
           rider_lng = ?,
           payment_status = CASE WHEN ? = 'DELIVERED' THEN 'PAID' ELSE payment_status END,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(nextStatus, nextLat, nextLng, nextStatus, orderId);

    const updated = getHydratedOrder(db, orderId)!;
    realtime.emitOrderUpdated(updated.id, updated.restaurantId, updated);
    if (nextLat !== null && nextLng !== null) {
      realtime.emitRiderLocation(
        updated.id,
        nextLat,
        nextLng,
        nextStatus === 'DELIVERED' ? 1 : 0
      );
    }

    res.json({ order: updated });
  });

  router.post('/orders/:id/location', requireAuth, requireRole('rider'), (req: AuthenticatedRequest, res) => {
    const orderId = Number(req.params.id);
    const parsed = locationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid lat and lng coordinates are required' });
      return;
    }

    const order = getHydratedOrder(db, orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (order.riderId !== req.user!.id) {
      res.status(403).json({ error: 'This delivery is not assigned to you' });
      return;
    }

    db.prepare(
      `UPDATE orders SET rider_lat = ?, rider_lng = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(parsed.data.lat, parsed.data.lng, orderId);

    realtime.emitRiderLocation(orderId, parsed.data.lat, parsed.data.lng, parsed.data.progress);
    res.json({ ok: true, lat: parsed.data.lat, lng: parsed.data.lng });
  });

  return router;
}
