import { Router } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { createAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { getHydratedOrder } from '../db/queries.js';
import type { RealtimeHub } from '../realtime/socket.js';
import type { CustomizationGroup, SelectedAddon } from '../types.js';

const createOrderSchema = z.object({
  restaurantId: z.number().int().positive(),
  deliveryAddress: z.string().min(5).max(250),
  deliveryLat: z.number().min(-90).max(90),
  deliveryLng: z.number().min(-180).max(180),
  promoCode: z.string().optional().nullable(),
  tipAmount: z.number().int().min(0).max(2000).default(0),
  paymentMethod: z.enum(['COD', 'GCASH', 'MAYA', 'CARD']),
  items: z
    .array(
      z.object({
        menuItemId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(30),
        selectedOptionIds: z.array(z.string()).default([]),
      })
    )
    .min(1),
});

const reviewSchema = z.object({
  restaurantRating: z.number().int().min(1).max(5),
  riderRating: z.number().int().min(1).max(5).optional(),
  comment: z.string().max(600).default(''),
});

export function createOrdersRouter(db: Database.Database, realtime: RealtimeHub): Router {
  const router = Router();
  const { requireAuth, requireRole } = createAuthMiddleware(db);

  router.post('/', requireAuth, requireRole('customer'), (req: AuthenticatedRequest, res) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order payload', details: parsed.error.flatten() });
      return;
    }

    const data = parsed.data;
    const restaurant = db
      .prepare('SELECT * FROM restaurants WHERE id = ?')
      .get(data.restaurantId) as Record<string, unknown> | undefined;

    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant not found' });
      return;
    }

    if (!restaurant.is_open) {
      res.status(400).json({ error: 'Restaurant is currently closed' });
      return;
    }

    let subtotal = 0;
    const resolvedItems: Array<{
      menuItemId: number;
      name: string;
      unitPrice: number;
      quantity: number;
      selectedAddons: SelectedAddon[];
      lineTotal: number;
    }> = [];

    for (const reqItem of data.items) {
      const menuItem = db
        .prepare('SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ?')
        .get(reqItem.menuItemId, data.restaurantId) as Record<string, unknown> | undefined;

      if (!menuItem) {
        res.status(400).json({ error: `Menu item #${reqItem.menuItemId} does not belong to this restaurant` });
        return;
      }

      if (!menuItem.is_available) {
        res.status(400).json({ error: `${String(menuItem.name)} is currently out of stock` });
        return;
      }

      const groups = JSON.parse(String(menuItem.customization_groups || '[]')) as CustomizationGroup[];
      const selectedAddons: SelectedAddon[] = [];
      let addonDelta = 0;

      for (const group of groups) {
        const picked = group.options.filter((opt) =>
          reqItem.selectedOptionIds.includes(`${group.id}:${opt.id}`) ||
          reqItem.selectedOptionIds.includes(opt.id)
        );
        for (const opt of picked.slice(0, group.maxSelect || 1)) {
          selectedAddons.push({
            groupId: group.id,
            groupName: group.name,
            optionId: opt.id,
            optionName: opt.name,
            priceDelta: opt.priceDelta,
          });
          addonDelta += opt.priceDelta;
        }
      }

      const unitPrice = Number(menuItem.price);
      const lineTotal = (unitPrice + addonDelta) * reqItem.quantity;
      subtotal += lineTotal;

      resolvedItems.push({
        menuItemId: Number(menuItem.id),
        name: String(menuItem.name),
        unitPrice,
        quantity: reqItem.quantity,
        selectedAddons,
        lineTotal,
      });
    }

    let discountAmount = 0;
    let appliedPromo: string | null = null;
    if (data.promoCode && data.promoCode.trim()) {
      const code = data.promoCode.trim().toUpperCase();
      const promo = db
        .prepare('SELECT * FROM promo_codes WHERE code = ? AND is_active = 1')
        .get(code) as Record<string, unknown> | undefined;

      if (promo && subtotal >= Number(promo.min_order)) {
        const raw =
          String(promo.discount_type) === 'percent'
            ? Math.round((subtotal * Number(promo.discount_value)) / 100)
            : Number(promo.discount_value);
        discountAmount = Math.min(raw, Number(promo.max_discount), subtotal);
        appliedPromo = code;
      }
    }

    const deliveryFee = Number(restaurant.delivery_fee);
    const totalAmount = Math.max(0, subtotal - discountAmount) + deliveryFee + data.tipAmount;
    const orderCode = `CRV-${Math.floor(1000 + Math.random() * 9000)}`;
    const paymentStatus = data.paymentMethod === 'COD' ? 'PENDING_COD' : 'PAID';

    const createTx = db.transaction(() => {
      const orderRes = db
        .prepare(
          `INSERT INTO orders (
            order_code, customer_id, restaurant_id, status, kitchen_status,
            delivery_address, delivery_lat, delivery_lng, subtotal, delivery_fee,
            promo_code, discount_amount, tip_amount, total_amount, payment_method,
            payment_status, estimated_minutes
          ) VALUES (?, ?, ?, 'PLACED', 'PENDING', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          orderCode,
          req.user!.id,
          data.restaurantId,
          data.deliveryAddress.trim(),
          data.deliveryLat,
          data.deliveryLng,
          subtotal,
          deliveryFee,
          appliedPromo,
          discountAmount,
          data.tipAmount,
          totalAmount,
          data.paymentMethod,
          paymentStatus,
          Number(restaurant.prep_time_min) + 12
        );

      const newOrderId = Number(orderRes.lastInsertRowid);
      const insertItem = db.prepare(
        `INSERT INTO order_items (order_id, menu_item_id, name, unit_price, quantity, selected_addons, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );

      for (const it of resolvedItems) {
        insertItem.run(
          newOrderId,
          it.menuItemId,
          it.name,
          it.unitPrice,
          it.quantity,
          JSON.stringify(it.selectedAddons),
          it.lineTotal
        );
      }

      return newOrderId;
    });

    const orderId = createTx();
    const order = getHydratedOrder(db, orderId)!;
    realtime.emitNewOrder(order.restaurantId, order);
    res.status(201).json({ order });
  });

  router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare('SELECT id FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50')
      .all(req.user!.id) as Array<{ id: number }>;

    const orders = rows.map((r) => getHydratedOrder(db, r.id)).filter(Boolean);
    res.json({ orders });
  });

  router.get('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const orderId = Number(req.params.id);
    if (!Number.isInteger(orderId)) {
      res.status(400).json({ error: 'Invalid order ID' });
      return;
    }

    const order = getHydratedOrder(db, orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    const user = req.user!;
    const isCustomer = order.customerId === user.id;
    const isRider = order.riderId === user.id || user.role === 'rider';
    const isOwner =
      user.role === 'restaurant' &&
      Boolean(
        db
          .prepare('SELECT id FROM restaurants WHERE id = ? AND owner_id = ?')
          .get(order.restaurantId, user.id)
      );

    if (!isCustomer && !isRider && !isOwner) {
      res.status(403).json({ error: 'Not authorized to view this order' });
      return;
    }

    res.json({ order });
  });

  router.post('/:id/review', requireAuth, requireRole('customer'), (req: AuthenticatedRequest, res) => {
    const orderId = Number(req.params.id);
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid review data', details: parsed.error.flatten() });
      return;
    }

    const order = getHydratedOrder(db, orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (order.customerId !== req.user!.id) {
      res.status(403).json({ error: 'You can only review your own orders' });
      return;
    }

    if (order.status !== 'DELIVERED') {
      res.status(400).json({ error: 'You can only review delivered orders' });
      return;
    }

    const existing = db.prepare('SELECT id FROM reviews WHERE order_id = ?').get(orderId);
    if (existing) {
      res.status(409).json({ error: 'This order has already been reviewed' });
      return;
    }

    const reviewTx = db.transaction(() => {
      db.prepare(
        `INSERT INTO reviews (order_id, customer_id, restaurant_id, rider_id, restaurant_rating, rider_rating, comment)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        orderId,
        req.user!.id,
        order.restaurantId,
        order.riderId,
        parsed.data.restaurantRating,
        parsed.data.riderRating ?? null,
        parsed.data.comment.trim()
      );

      const rest = db
        .prepare('SELECT rating_avg, rating_count FROM restaurants WHERE id = ?')
        .get(order.restaurantId) as { rating_avg: number; rating_count: number };

      const newCount = rest.rating_count + 1;
      const newAvg =
        (rest.rating_avg * rest.rating_count + parsed.data.restaurantRating) / newCount;

      db.prepare('UPDATE restaurants SET rating_avg = ?, rating_count = ? WHERE id = ?').run(
        Number(newAvg.toFixed(2)),
        newCount,
        order.restaurantId
      );
    });

    reviewTx();
    const updatedOrder = getHydratedOrder(db, orderId);
    res.status(201).json({ order: updatedOrder });
  });

  return router;
}
