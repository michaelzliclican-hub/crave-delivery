import type Database from 'better-sqlite3';

export interface HydratedOrder {
  id: number;
  orderCode: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  restaurantId: number;
  restaurantName: string;
  restaurantAddress: string;
  restaurantLat: number;
  restaurantLng: number;
  restaurantCover: string;
  riderId: number | null;
  riderName: string | null;
  riderPhone: string | null;
  status: string;
  kitchenStatus: string;
  rejectionReason: string | null;
  deliveryAddress: string;
  deliveryLat: number;
  deliveryLng: number;
  subtotal: number;
  deliveryFee: number;
  promoCode: string | null;
  discountAmount: number;
  tipAmount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  riderLat: number | null;
  riderLng: number | null;
  estimatedMinutes: number;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: number;
    menuItemId: number | null;
    name: string;
    unitPrice: number;
    quantity: number;
    selectedAddons: Array<{
      groupId: string;
      groupName: string;
      optionId: string;
      optionName: string;
      priceDelta: number;
    }>;
    lineTotal: number;
  }>;
  review: {
    id: number;
    restaurantRating: number;
    riderRating: number | null;
    comment: string;
    createdAt: string;
  } | null;
}

export function getHydratedOrder(db: Database.Database, orderId: number): HydratedOrder | null {
  const row = db
    .prepare(
      `
      SELECT
        o.*,
        c.name AS customer_name,
        c.phone AS customer_phone,
        r.name AS restaurant_name,
        r.address AS restaurant_address,
        r.lat AS restaurant_lat,
        r.lng AS restaurant_lng,
        r.cover_image AS restaurant_cover,
        d.name AS rider_name,
        d.phone AS rider_phone
      FROM orders o
      JOIN users c ON c.id = o.customer_id
      JOIN restaurants r ON r.id = o.restaurant_id
      LEFT JOIN users d ON d.id = o.rider_id
      WHERE o.id = ?
    `
    )
    .get(orderId) as Record<string, unknown> | undefined;

  if (!row) return null;

  const items = db
    .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC')
    .all(orderId) as Array<Record<string, unknown>>;

  const review = db
    .prepare('SELECT * FROM reviews WHERE order_id = ?')
    .get(orderId) as Record<string, unknown> | undefined;

  return {
    id: Number(row.id),
    orderCode: String(row.order_code),
    customerId: Number(row.customer_id),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    restaurantId: Number(row.restaurant_id),
    restaurantName: String(row.restaurant_name),
    restaurantAddress: String(row.restaurant_address),
    restaurantLat: Number(row.restaurant_lat),
    restaurantLng: Number(row.restaurant_lng),
    restaurantCover: String(row.restaurant_cover),
    riderId: row.rider_id ? Number(row.rider_id) : null,
    riderName: row.rider_name ? String(row.rider_name) : null,
    riderPhone: row.rider_phone ? String(row.rider_phone) : null,
    status: String(row.status),
    kitchenStatus: String(row.kitchen_status),
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : null,
    deliveryAddress: String(row.delivery_address),
    deliveryLat: Number(row.delivery_lat),
    deliveryLng: Number(row.delivery_lng),
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.delivery_fee),
    promoCode: row.promo_code ? String(row.promo_code) : null,
    discountAmount: Number(row.discount_amount),
    tipAmount: Number(row.tip_amount),
    totalAmount: Number(row.total_amount),
    paymentMethod: String(row.payment_method),
    paymentStatus: String(row.payment_status),
    riderLat: row.rider_lat !== null ? Number(row.rider_lat) : null,
    riderLng: row.rider_lng !== null ? Number(row.rider_lng) : null,
    estimatedMinutes: Number(row.estimated_minutes),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    items: items.map((it) => ({
      id: Number(it.id),
      menuItemId: it.menu_item_id ? Number(it.menu_item_id) : null,
      name: String(it.name),
      unitPrice: Number(it.unit_price),
      quantity: Number(it.quantity),
      selectedAddons: JSON.parse(String(it.selected_addons || '[]')),
      lineTotal: Number(it.line_total),
    })),
    review: review
      ? {
          id: Number(review.id),
          restaurantRating: Number(review.restaurant_rating),
          riderRating: review.rider_rating !== null ? Number(review.rider_rating) : null,
          comment: String(review.comment || ''),
          createdAt: String(review.created_at),
        }
      : null,
  };
}

export function formatRestaurantRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    ownerId: Number(row.owner_id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description),
    cuisines: JSON.parse(String(row.cuisines || '[]')) as string[],
    address: String(row.address),
    city: String(row.city),
    lat: Number(row.lat),
    lng: Number(row.lng),
    coverImage: String(row.cover_image),
    priceForTwo: Number(row.price_for_two),
    deliveryFee: Number(row.delivery_fee),
    prepTimeMin: Number(row.prep_time_min),
    ratingAvg: Number(Number(row.rating_avg).toFixed(1)),
    ratingCount: Number(row.rating_count),
    isOpen: Boolean(row.is_open),
    isPromoted: Boolean(row.is_promoted),
  };
}

export function formatMenuItemRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    restaurantId: Number(row.restaurant_id),
    category: String(row.category),
    name: String(row.name),
    description: String(row.description || ''),
    price: Number(row.price),
    imageUrl: String(row.image_url || ''),
    isVeg: Boolean(row.is_veg),
    isBestseller: Boolean(row.is_bestseller),
    isAvailable: Boolean(row.is_available),
    customizationGroups: JSON.parse(String(row.customization_groups || '[]')),
  };
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}
