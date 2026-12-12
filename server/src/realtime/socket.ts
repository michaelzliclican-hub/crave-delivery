import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';

export interface RealtimeHub {
  io: SocketIOServer | null;
  emitOrderUpdated: (orderId: number, restaurantId: number, payload: unknown) => void;
  emitNewOrder: (restaurantId: number, payload: unknown) => void;
  emitDeliveryAvailable: (payload: unknown) => void;
  emitDeliveryClaimed: (orderId: number, riderId: number) => void;
  emitRiderLocation: (orderId: number, lat: number, lng: number, progress?: number) => void;
}

export function createRealtimeHub(httpServer?: HttpServer): RealtimeHub {
  const io = httpServer
    ? new SocketIOServer(httpServer, {
        cors: {
          origin: '*',
          methods: ['GET', 'POST', 'PATCH', 'DELETE'],
        },
      })
    : null;

  if (io) {
    io.on('connection', (socket) => {
      socket.on('join:order', (orderId: number | string) => {
        socket.join(`order:${orderId}`);
      });

      socket.on('leave:order', (orderId: number | string) => {
        socket.leave(`order:${orderId}`);
      });

      socket.on('join:restaurant', (restaurantId: number | string) => {
        socket.join(`restaurant:${restaurantId}`);
      });

      socket.on('join:riders', () => {
        socket.join('riders:online');
      });

      socket.on('leave:riders', () => {
        socket.leave('riders:online');
      });
    });
  }

  return {
    io,
    emitOrderUpdated(orderId, restaurantId, payload) {
      if (!io) return;
      io.to(`order:${orderId}`).emit('order:updated', payload);
      io.to(`restaurant:${restaurantId}`).emit('order:updated', payload);
      io.to('riders:online').emit('order:updated', payload);
    },
    emitNewOrder(restaurantId, payload) {
      if (!io) return;
      io.to(`restaurant:${restaurantId}`).emit('order:new', payload);
    },
    emitDeliveryAvailable(payload) {
      if (!io) return;
      io.to('riders:online').emit('delivery:available', payload);
    },
    emitDeliveryClaimed(orderId, riderId) {
      if (!io) return;
      io.to('riders:online').emit('delivery:claimed', { orderId, riderId });
    },
    emitRiderLocation(orderId, lat, lng, progress) {
      if (!io) return;
      io.to(`order:${orderId}`).emit('rider:location', {
        orderId,
        lat,
        lng,
        progress,
        timestamp: new Date().toISOString(),
      });
    },
  };
}
