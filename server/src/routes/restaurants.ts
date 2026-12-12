import { Router } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { formatMenuItemRow, formatRestaurantRow } from '../db/queries.js';

const validatePromoSchema = z.object({
  code: z.string().min(1),
  subtotal: z.number().nonnegative(),
});

export function createRestaurantsRouter(db: Database.Database): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const cuisine = String(req.query.cuisine || '').trim().toLowerCase();
    const minRating = Number(req.query.minRating || 0);
    const maxPrice = Number(req.query.maxPrice || 0);
    const vegOnly = req.query.vegOnly === 'true';
    const fastDelivery = req.query.fastDelivery === 'true';
    const sort = String(req.query.sort || 'recommended');

    const rows = db
      .prepare('SELECT * FROM restaurants ORDER BY is_promoted DESC, rating_avg DESC')
      .all() as Array<Record<string, unknown>>;

    let restaurants = rows.map(formatRestaurantRow);

    if (search) {
      const matchingIdsFromMenu = new Set(
        (
          db
            .prepare(
              `SELECT DISTINCT restaurant_id FROM menu_items
               WHERE LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ?`
            )
            .all(`%${search}%`, `%${search}%`, `%${search}%`) as Array<{ restaurant_id: number }>
        ).map((r) => r.restaurant_id)
      );

      restaurants = restaurants.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          r.description.toLowerCase().includes(search) ||
          r.city.toLowerCase().includes(search) ||
          r.cuisines.some((c) => c.toLowerCase().includes(search)) ||
          matchingIdsFromMenu.has(r.id)
      );
    }

    if (cuisine && cuisine !== 'all') {
      restaurants = restaurants.filter((r) =>
        r.cuisines.some((c) => c.toLowerCase() === cuisine)
      );
    }

    if (minRating > 0) {
      restaurants = restaurants.filter((r) => r.ratingAvg >= minRating);
    }

    if (maxPrice > 0) {
      restaurants = restaurants.filter((r) => r.priceForTwo <= maxPrice);
    }

    if (fastDelivery) {
      restaurants = restaurants.filter((r) => r.prepTimeMin <= 22);
    }

    if (vegOnly) {
      const vegRestIds = new Set(
        (
          db
            .prepare('SELECT DISTINCT restaurant_id FROM menu_items WHERE is_veg = 1 AND is_available = 1')
            .all() as Array<{ restaurant_id: number }>
        ).map((r) => r.restaurant_id)
      );
      restaurants = restaurants.filter((r) => vegRestIds.has(r.id));
    }

    switch (sort) {
      case 'rating':
        restaurants.sort((a, b) => b.ratingAvg - a.ratingAvg);
        break;
      case 'delivery_time':
        restaurants.sort((a, b) => a.prepTimeMin - b.prepTimeMin);
        break;
      case 'price_low':
        restaurants.sort((a, b) => a.priceForTwo - b.priceForTwo);
        break;
      case 'price_high':
        restaurants.sort((a, b) => b.priceForTwo - a.priceForTwo);
        break;
      default:
        break;
    }

    res.json({ restaurants });
  });

  router.get('/promos/active', (_req, res) => {
    const promos = db
      .prepare('SELECT * FROM promo_codes WHERE is_active = 1 ORDER BY min_order ASC')
      .all() as Array<Record<string, unknown>>;

    res.json({
      promos: promos.map((p) => ({
        code: String(p.code),
        description: String(p.description),
        discountType: String(p.discount_type),
        discountValue: Number(p.discount_value),
        minOrder: Number(p.min_order),
        maxDiscount: Number(p.max_discount),
      })),
    });
  });

  router.post('/promos/validate', (req, res) => {
    const parsed = validatePromoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid promo validation request' });
      return;
    }

    const code = parsed.data.code.trim().toUpperCase();
    const promo = db
      .prepare('SELECT * FROM promo_codes WHERE code = ? AND is_active = 1')
      .get(code) as Record<string, unknown> | undefined;

    if (!promo) {
      res.status(404).json({ error: 'Promo code not found or expired' });
      return;
    }

    const minOrder = Number(promo.min_order);
    if (parsed.data.subtotal < minOrder) {
      res.status(400).json({
        error: `Minimum order of ₱${minOrder} required for ${code}`,
      });
      return;
    }

    const discountType = String(promo.discount_type);
    const discountValue = Number(promo.discount_value);
    const maxDiscount = Number(promo.max_discount);

    let discountAmount =
      discountType === 'percent'
        ? Math.round((parsed.data.subtotal * discountValue) / 100)
        : discountValue;
    discountAmount = Math.min(discountAmount, maxDiscount, parsed.data.subtotal);

    res.json({
      valid: true,
      code,
      description: String(promo.description),
      discountAmount,
    });
  });

  router.get('/:id', (req, res) => {
    const idParam = req.params.id;
    const row = (
      /^\d+$/.test(idParam)
        ? db.prepare('SELECT * FROM restaurants WHERE id = ?').get(Number(idParam))
        : db.prepare('SELECT * FROM restaurants WHERE slug = ?').get(idParam)
    ) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Restaurant not found' });
      return;
    }

    const restaurant = formatRestaurantRow(row);
    const menuRows = db
      .prepare('SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY is_bestseller DESC, category ASC, id ASC')
      .all(restaurant.id) as Array<Record<string, unknown>>;

    const reviewRows = db
      .prepare(
        `SELECT rv.*, u.name AS customer_name
         FROM reviews rv
         JOIN users u ON u.id = rv.customer_id
         WHERE rv.restaurant_id = ?
         ORDER BY rv.created_at DESC
         LIMIT 25`
      )
      .all(restaurant.id) as Array<Record<string, unknown>>;

    res.json({
      restaurant,
      menu: menuRows.map(formatMenuItemRow),
      reviews: reviewRows.map((rv) => ({
        id: Number(rv.id),
        customerName: String(rv.customer_name),
        restaurantRating: Number(rv.restaurant_rating),
        riderRating: rv.rider_rating !== null ? Number(rv.rider_rating) : null,
        comment: String(rv.comment || ''),
        createdAt: String(rv.created_at),
      })),
    });
  });

  return router;
}
