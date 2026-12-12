import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createDatabase } from '../db/connection.js';
import { initSchema } from '../db/schema.js';
import { seedDatabase } from '../db/seed.js';
import { createRealtimeHub } from '../realtime/socket.js';
import { createApp } from '../app.js';

describe('Crave Three-Sided Marketplace API', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    const db = createDatabase(':memory:');
    initSchema(db);
    seedDatabase(db);
    const realtime = createRealtimeHub();
    app = createApp(db, realtime);
  });

  async function loginAs(email: string) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'demo1234' });
    expect(res.status).toBe(200);
    return res.body as { token: string; user: { id: number; role: string } };
  }

  it('lists Metro Manila restaurants with filters and validates promo codes', async () => {
    const listRes = await request(app).get('/api/restaurants?cuisine=Filipino&minRating=4.5');
    expect(listRes.status).toBe(200);
    expect(listRes.body.restaurants.length).toBeGreaterThanOrEqual(2);

    const promoRes = await request(app)
      .post('/api/restaurants/promos/validate')
      .send({ code: 'CRAVE20', subtotal: 500 });
    expect(promoRes.status).toBe(200);
    expect(promoRes.body.discountAmount).toBe(100);
  });

  it('enforces role-based access control across portals', async () => {
    const customer = await loginAs('maya@crave.ph');
    const partnerRes = await request(app)
      .get('/api/partner/dashboard')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(partnerRes.status).toBe(403);

    const riderRes = await request(app)
      .get('/api/rider/dashboard')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(riderRes.status).toBe(403);
  });

  it('completes the full 3-sided order lifecycle: Customer -> Partner -> Rider -> Review', async () => {
    const customer = await loginAs('maya@crave.ph');
    const partner = await loginAs('partner@manam.ph');
    const rider = await loginAs('kuya.jun@crave.ph');

    // 1. Customer inspects Manam menu
    const restRes = await request(app).get('/api/restaurants/manam-comfort-filipino');
    expect(restRes.status).toBe(200);
    const restaurant = restRes.body.restaurant;
    const sisig = restRes.body.menu.find(
      (m: { name: string }) => m.name === 'House Crispy Sisig'
    );
    expect(sisig).toBeDefined();

    // 2. Customer places order with portion add-on, promo code, and tip
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({
        restaurantId: restaurant.id,
        deliveryAddress: 'High Street South Corporate Plaza, BGC, Taguig',
        deliveryLat: 14.5488,
        deliveryLng: 121.0499,
        promoCode: 'CRAVE20',
        tipAmount: 50,
        paymentMethod: 'GCASH',
        items: [
          {
            menuItemId: sisig.id,
            quantity: 1,
            selectedOptionIds: ['portion:medium', 'addons:garlic-rice'],
          },
        ],
      });

    expect(orderRes.status).toBe(201);
    const order = orderRes.body.order;
    // Base 295 + Medium 145 + Garlic Rice 55 = 495
    expect(order.subtotal).toBe(495);
    expect(order.discountAmount).toBe(99); // 20% of 495
    expect(order.tipAmount).toBe(50);
    expect(order.status).toBe('PLACED');

    // 3. Restaurant Partner accepts -> prepares -> marks ready
    const acceptRes = await request(app)
      .patch(`/api/partner/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${partner.token}`)
      .send({ action: 'ACCEPT' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.order.status).toBe('ACCEPTED');

    const prepRes = await request(app)
      .patch(`/api/partner/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${partner.token}`)
      .send({ action: 'PREPARING' });
    expect(prepRes.status).toBe(200);

    const readyRes = await request(app)
      .patch(`/api/partner/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${partner.token}`)
      .send({ action: 'READY' });
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.order.kitchenStatus).toBe('READY');

    // 4. Rider sees available job, claims it, updates GPS, arrives, picks up, delivers
    const riderDash = await request(app)
      .get('/api/rider/dashboard')
      .set('Authorization', `Bearer ${rider.token}`);
    expect(riderDash.status).toBe(200);
    expect(riderDash.body.availableJobs.some((j: { id: number }) => j.id === order.id)).toBe(true);

    const claimRes = await request(app)
      .post(`/api/rider/orders/${order.id}/claim`)
      .set('Authorization', `Bearer ${rider.token}`);
    expect(claimRes.status).toBe(200);
    expect(claimRes.body.order.status).toBe('RIDER_ASSIGNED');

    const arrivedRes = await request(app)
      .patch(`/api/rider/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${rider.token}`)
      .send({ status: 'ARRIVED_AT_RESTAURANT' });
    expect(arrivedRes.status).toBe(200);

    const pickedRes = await request(app)
      .patch(`/api/rider/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${rider.token}`)
      .send({ status: 'PICKED_UP' });
    expect(pickedRes.status).toBe(200);

    const locRes = await request(app)
      .post(`/api/rider/orders/${order.id}/location`)
      .set('Authorization', `Bearer ${rider.token}`)
      .send({ lat: 14.5495, lng: 121.0485, progress: 0.5 });
    expect(locRes.status).toBe(200);

    const deliveredRes = await request(app)
      .patch(`/api/rider/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${rider.token}`)
      .send({ status: 'DELIVERED' });
    expect(deliveredRes.status).toBe(200);
    expect(deliveredRes.body.order.status).toBe('DELIVERED');

    // 5. Customer submits restaurant & rider review
    const reviewRes = await request(app)
      .post(`/api/orders/${order.id}/review`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({
        restaurantRating: 5,
        riderRating: 5,
        comment: 'Super fast delivery and amazing crispy sisig!',
      });
    expect(reviewRes.status).toBe(201);
    expect(reviewRes.body.order.review.restaurantRating).toBe(5);
  });

  it('allows Restaurant Partner full menu CRUD', async () => {
    const partner = await loginAs('partner@manam.ph');

    const createRes = await request(app)
      .post('/api/partner/menu')
      .set('Authorization', `Bearer ${partner.token}`)
      .send({
        category: 'Limited Specials',
        name: 'Crispy Pata Bites',
        description: 'Bite-sized crispy pork knuckle with spiced soy-vinegar.',
        price: 365,
        isVeg: false,
        isBestseller: true,
      });
    expect(createRes.status).toBe(201);
    const itemId = createRes.body.item.id;

    const toggleRes = await request(app)
      .patch(`/api/partner/menu/${itemId}`)
      .set('Authorization', `Bearer ${partner.token}`)
      .send({ isAvailable: false });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.item.isAvailable).toBe(false);

    const delRes = await request(app)
      .delete(`/api/partner/menu/${itemId}`)
      .set('Authorization', `Bearer ${partner.token}`);
    expect(delRes.status).toBe(200);
  });
});
