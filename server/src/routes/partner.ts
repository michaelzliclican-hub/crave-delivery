import { Router } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { createAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  formatMenuItemRow,
  formatRestaurantRow,
  getHydratedOrder,
} from '../db/queries.js';
import type { RealtimeHub } from '../realtime/socket.js';

const updateOrderStatusSchema = z.object({
  action: z.enum(['ACCEPT', 'REJECT', 'PREPARING', 'READY']),
  rejectionReason: z.string().max(250).optional(),
});

const customizationGroupSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  required: z.boolean().default(false),
  maxSelect: z.number().int().min(1).default(1),
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        priceDelta: z.number().int().min(0),
      })
    )
    .min(1),
});

const menuItemSchema = z.object({
  category: z.string().min(1).max(60),
  name: z.string().min(2).max(120),
  description: z.string().max(400).default(''),
  price: z.number().int().min(10).max(50000),
  imageUrl: z.string().max(500).default(''),
  isVeg: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  customizationGroups: z.array(customizationGroupSchema).default([]),
});

export function createPartnerRouter(db: Database.Database, realtime: RealtimeHub): Router {
  const router = Router();
  const { requireAuth, requireRole } = createAuthMiddleware(db);

  function getPartnerRestaurants(ownerId: number) {
    const rows = db
      .prepare('SELECT * FROM restaurants WHERE owner_id = ? ORDER BY id ASC')
      .all(ownerId) as Array<Record<string, unknown>>;
    return rows.map(formatRestaurantRow);
  }

  function resolveOwnedRestaurant(ownerId: number, requestedId?: number) {
    const restaurants = getPartnerRestaurants(ownerId);
    if (restaurants.length === 0) return null;
    if (requestedId) {
      return restaurants.find((r) => r.id === requestedId) || null;
    }
    return restaurants[0];
  }

  router.get('/dashboard', requireAuth, requireRole('restaurant'), (req: AuthenticatedRequest, res) => {
    const requestedRestId = req.query.restaurantId ? Number(req.query.restaurantId) : undefined;
    const restaurants = getPartnerRestaurants(req.user!.id);
    const activeRestaurant = resolveOwnedRestaurant(req.user!.id, requestedRestId);

    if (!activeRestaurant) {
      res.status(404).json({ error: 'No restaurant associated with this partner account' });
      return;
    }

    const orderRows = db
      .prepare('SELECT id FROM orders WHERE restaurant_id = ? ORDER BY created_at DESC LIMIT 60')
      .all(activeRestaurant.id) as Array<{ id: number }>;
    const orders = orderRows.map((r) => getHydratedOrder(db, r.id)!).filter(Boolean);

    const menuRows = db
      .prepare('SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY category ASC, id ASC')
      .all(activeRestaurant.id) as Array<Record<string, unknown>>;

    const reviewRows = db
      .prepare(
        `SELECT rv.*, u.name AS customer_name
         FROM reviews rv
         JOIN users u ON u.id = rv.customer_id
         WHERE rv.restaurant_id = ?
         ORDER BY rv.created_at DESC
         LIMIT 15`
      )
      .all(activeRestaurant.id) as Array<Record<string, unknown>>;

    const nonRejected = orders.filter((o) => o.status !== 'REJECTED');
    const totalRevenue = nonRejected.reduce((sum, o) => sum + Math.max(0, o.subtotal - o.discountAmount), 0);
    const activeCount = orders.filter((o) => !['DELIVERED', 'REJECTED'].includes(o.status)).length;

    res.json({
      restaurants,
      restaurant: activeRestaurant,
      stats: {
        totalOrders: nonRejected.length,
        activeOrders: activeCount,
        revenue: totalRevenue,
        ratingAvg: activeRestaurant.ratingAvg,
        ratingCount: activeRestaurant.ratingCount,
      },
      orders,
      menu: menuRows.map(formatMenuItemRow),
      reviews: reviewRows.map((rv) => ({
        id: Number(rv.id),
        customerName: String(rv.customer_name),
        restaurantRating: Number(rv.restaurant_rating),
        comment: String(rv.comment || ''),
        createdAt: String(rv.created_at),
      })),
    });
  });

  router.patch(
    '/orders/:id/status',
    requireAuth,
    requireRole('restaurant'),
    (req: AuthenticatedRequest, res) => {
      const orderId = Number(req.params.id);
      const parsed = updateOrderStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid status action' });
        return;
      }

      const order = getHydratedOrder(db, orderId);
      if (!order) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }

      const owned = db
        .prepare('SELECT id FROM restaurants WHERE id = ? AND owner_id = ?')
        .get(order.restaurantId, req.user!.id);

      if (!owned) {
        res.status(403).json({ error: 'You do not own this restaurant' });
        return;
      }

      const { action, rejectionReason } = parsed.data;
      let nextKitchenStatus = order.kitchenStatus;
      let nextStatus = order.status;

      if (action === 'ACCEPT') {
        if (order.status !== 'PLACED') {
          res.status(400).json({ error: 'Only newly placed orders can be accepted' });
          return;
        }
        nextKitchenStatus = 'ACCEPTED';
        nextStatus = 'ACCEPTED';
      } else if (action === 'REJECT') {
        if (order.status !== 'PLACED') {
          res.status(400).json({ error: 'Only newly placed orders can be rejected' });
          return;
        }
        nextKitchenStatus = 'REJECTED';
        nextStatus = 'REJECTED';
      } else if (action === 'PREPARING') {
        nextKitchenStatus = 'PREPARING';
        if (['ACCEPTED', 'PLACED'].includes(order.status)) {
          nextStatus = 'PREPARING';
        }
      } else if (action === 'READY') {
        nextKitchenStatus = 'READY';
        if (['ACCEPTED', 'PREPARING'].includes(order.status)) {
          nextStatus = 'READY_FOR_PICKUP';
        }
      }

      db.prepare(
        `UPDATE orders
         SET status = ?, kitchen_status = ?, rejection_reason = COALESCE(?, rejection_reason), updated_at = datetime('now')
         WHERE id = ?`
      ).run(nextStatus, nextKitchenStatus, rejectionReason || null, orderId);

      const updated = getHydratedOrder(db, orderId)!;
      realtime.emitOrderUpdated(updated.id, updated.restaurantId, updated);

      if (action === 'ACCEPT' || (action === 'READY' && !updated.riderId)) {
        realtime.emitDeliveryAvailable(updated);
      }

      res.json({ order: updated });
    }
  );

  router.post('/menu', requireAuth, requireRole('restaurant'), (req: AuthenticatedRequest, res) => {
    const parsed = menuItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid menu item data', details: parsed.error.flatten() });
      return;
    }

    const requestedRestId = req.body.restaurantId ? Number(req.body.restaurantId) : undefined;
    const restaurant = resolveOwnedRestaurant(req.user!.id, requestedRestId);
    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant not found for this partner' });
      return;
    }

    const d = parsed.data;
    const result = db
      .prepare(
        `INSERT INTO menu_items (
          restaurant_id, category, name, description, price, image_url,
          is_veg, is_bestseller, is_available, customization_groups
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        restaurant.id,
        d.category.trim(),
        d.name.trim(),
        d.description.trim(),
        d.price,
        d.imageUrl.trim() ||
          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
        d.isVeg ? 1 : 0,
        d.isBestseller ? 1 : 0,
        d.isAvailable ? 1 : 0,
        JSON.stringify(d.customizationGroups)
      );

    const row = db
      .prepare('SELECT * FROM menu_items WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;

    res.status(201).json({ item: formatMenuItemRow(row) });
  });

  router.patch('/menu/:itemId', requireAuth, requireRole('restaurant'), (req: AuthenticatedRequest, res) => {
    const itemId = Number(req.params.itemId);
    const existing = db
      .prepare(
        `SELECT m.* FROM menu_items m
         JOIN restaurants r ON r.id = m.restaurant_id
         WHERE m.id = ? AND r.owner_id = ?`
      )
      .get(itemId, req.user!.id) as Record<string, unknown> | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Menu item not found' });
      return;
    }

    const partial = menuItemSchema.partial().safeParse(req.body);
    if (!partial.success) {
      res.status(400).json({ error: 'Invalid menu update payload', details: partial.error.flatten() });
      return;
    }

    const d = partial.data;
    db.prepare(
      `UPDATE menu_items SET
        category = ?,
        name = ?,
        description = ?,
        price = ?,
        image_url = ?,
        is_veg = ?,
        is_bestseller = ?,
        is_available = ?,
        customization_groups = ?
       WHERE id = ?`
    ).run(
      d.category !== undefined ? d.category.trim() : existing.category,
      d.name !== undefined ? d.name.trim() : existing.name,
      d.description !== undefined ? d.description.trim() : existing.description,
      d.price !== undefined ? d.price : existing.price,
      d.imageUrl !== undefined ? d.imageUrl.trim() : existing.image_url,
      d.isVeg !== undefined ? (d.isVeg ? 1 : 0) : existing.is_veg,
      d.isBestseller !== undefined ? (d.isBestseller ? 1 : 0) : existing.is_bestseller,
      d.isAvailable !== undefined ? (d.isAvailable ? 1 : 0) : existing.is_available,
      d.customizationGroups !== undefined
        ? JSON.stringify(d.customizationGroups)
        : existing.customization_groups,
      itemId
    );

    const updated = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(itemId) as Record<string, unknown>;
    res.json({ item: formatMenuItemRow(updated) });
  });

  router.delete('/menu/:itemId', requireAuth, requireRole('restaurant'), (req: AuthenticatedRequest, res) => {
    const itemId = Number(req.params.itemId);
    const existing = db
      .prepare(
        `SELECT m.id FROM menu_items m
         JOIN restaurants r ON r.id = m.restaurant_id
         WHERE m.id = ? AND r.owner_id = ?`
      )
      .get(itemId, req.user!.id);

    if (!existing) {
      res.status(404).json({ error: 'Menu item not found' });
      return;
    }

    db.prepare('DELETE FROM menu_items WHERE id = ?').run(itemId);
    res.json({ deleted: true, id: itemId });
  });

  return router;
}
