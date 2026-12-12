import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Clock,
  Phone,
  Bike,
  Star,
  ArrowLeft,
  AlertTriangle,
  Wifi,
} from 'lucide-react';
import { apiFetch, formatPHP, ORDER_STATUS_LABELS } from '../lib/api';
import { useSocket } from '../context/SocketContext';
import { LiveTrackingMap } from '../components/LiveTrackingMap';
import { RatingModal } from '../components/RatingModal';
import type { Order } from '../types';

const TIMELINE_STEPS = [
  { key: 'PLACED', label: 'Order Placed', sub: 'Sent to restaurant kitchen' },
  { key: 'ACCEPTED', label: 'Order Confirmed', sub: 'Restaurant accepted your order' },
  { key: 'PREPARING', label: 'Preparing Food', sub: 'Chefs are cooking your meal fresh' },
  { key: 'READY_FOR_PICKUP', label: 'Ready for Pickup', sub: 'Packed and waiting for rider' },
  { key: 'PICKED_UP', label: 'Out for Delivery', sub: 'Rider is on the way to you' },
  { key: 'DELIVERED', label: 'Delivered', sub: 'Enjoy your meal!' },
];

const STATUS_RANK: Record<string, number> = {
  PLACED: 0,
  ACCEPTED: 1,
  PREPARING: 2,
  READY_FOR_PICKUP: 3,
  RIDER_ASSIGNED: 3,
  ARRIVED_AT_RESTAURANT: 3,
  PICKED_UP: 4,
  DELIVERED: 5,
};

export function OrderTrackingPage() {
  const { id } = useParams();
  const { socket, connected } = useSocket();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRating, setShowRating] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ order: Order }>(`/api/orders/${id}`)
      .then((d) => setOrder(d.order))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load order'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('join:order', id);

    const onOrderUpdated = (updated: Order) => {
      if (String(updated.id) === String(id)) {
        setOrder(updated);
      }
    };

    const onRiderLocation = (payload: { orderId: number; lat: number; lng: number }) => {
      if (String(payload.orderId) === String(id)) {
        setOrder((prev) =>
          prev ? { ...prev, riderLat: payload.lat, riderLng: payload.lng } : prev
        );
      }
    };

    socket.on('order:updated', onOrderUpdated);
    socket.on('rider:location', onRiderLocation);

    return () => {
      socket.emit('leave:order', id);
      socket.off('order:updated', onOrderUpdated);
      socket.off('rider:location', onRiderLocation);
    };
  }, [socket, id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-96 bg-gray-200 rounded-2xl" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="text-red-600 font-semibold">{error || 'Order not found'}</p>
        <Link to="/orders" className="text-sm text-[#E23744] font-semibold underline">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const currentRank = STATUS_RANK[order.status] ?? 0;
  const badge = ORDER_STATUS_LABELS[order.status] || {
    label: order.status,
    color: 'bg-gray-100 text-gray-800',
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/orders"
            className="p-2 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-[#E23744]"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display font-extrabold text-2xl text-[#1C1C1C]">
                Order {order.orderCode}
              </h1>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${badge.color}`}>
                {badge.label}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {order.restaurantName} → {order.deliveryAddress}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full ${
              connected ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            {connected ? 'Live Tracking Connected' : 'Reconnecting...'}
          </span>
        </div>
      </div>

      {order.status === 'REJECTED' && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-sm text-red-800">Order was declined by the restaurant</h3>
            <p className="text-xs text-red-700 mt-0.5">
              Reason: {order.rejectionReason || 'Kitchen is currently at capacity.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Map + Rider Card */}
        <div className="lg:col-span-7 space-y-4">
          <LiveTrackingMap
            restaurantLat={order.restaurantLat}
            restaurantLng={order.restaurantLng}
            restaurantName={order.restaurantName}
            deliveryLat={order.deliveryLat}
            deliveryLng={order.deliveryLng}
            deliveryAddress={order.deliveryAddress}
            riderLat={order.riderLat}
            riderLng={order.riderLng}
            riderName={order.riderName}
            heightClass="h-[420px]"
          />

          {/* Rider Info Card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <Bike className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Delivery Partner
                </div>
                <div className="font-display font-bold text-base text-[#1C1C1C]">
                  {order.riderName || 'Matching with a nearby rider...'}
                </div>
                {order.riderPhone && (
                  <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3" />
                    {order.riderPhone}
                  </div>
                )}
              </div>
            </div>

            {order.status !== 'DELIVERED' && order.status !== 'REJECTED' && (
              <div className="text-right">
                <div className="text-xs text-gray-400">Est. Arrival</div>
                <div className="font-display font-extrabold text-lg text-[#E23744] flex items-center gap-1 tabular-nums">
                  <Clock className="w-4 h-4" />
                  {order.estimatedMinutes} min
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Timeline + Receipt + Rating */}
        <div className="lg:col-span-5 space-y-4">
          {/* Status Timeline */}
          {order.status !== 'REJECTED' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h2 className="font-display font-bold text-base text-[#1C1C1C] mb-4">
                Live Order Progress
              </h2>
              <div className="space-y-4">
                {TIMELINE_STEPS.map((step, idx) => {
                  const done = idx <= currentRank;
                  const isCurrent = idx === currentRank;
                  return (
                    <div key={step.key} className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {done ? (
                          <CheckCircle2
                            className={`w-5 h-5 ${
                              isCurrent ? 'text-[#E23744]' : 'text-emerald-600'
                            }`}
                          />
                        ) : (
                          <Circle className="w-5 h-5 text-gray-300" />
                        )}
                      </div>
                      <div>
                        <div
                          className={`text-sm font-semibold ${
                            done ? 'text-[#1C1C1C]' : 'text-gray-400'
                          }`}
                        >
                          {step.label}
                        </div>
                        <div className="text-xs text-gray-500">{step.sub}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Post-delivery Rating CTA */}
          {order.status === 'DELIVERED' && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
              {order.review ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-emerald-900">
                      Thanks for your review!
                    </span>
                    <span className="flex items-center gap-1 text-xs font-bold text-emerald-800">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {order.review.restaurantRating}/5 Food
                      {order.review.riderRating ? ` · ${order.review.riderRating}/5 Rider` : ''}
                    </span>
                  </div>
                  {order.review.comment && (
                    <p className="text-xs text-emerald-800 italic">“{order.review.comment}”</p>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-sm text-emerald-900">
                      How was your order?
                    </h3>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      Rate {order.restaurantName} & {order.riderName || 'your rider'}.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowRating(true)}
                    className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Rate Order
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Receipt */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <h2 className="font-display font-bold text-base text-[#1C1C1C]">Order Summary</h2>
            <div className="space-y-2.5 text-sm">
              {order.items.map((it) => (
                <div key={it.id} className="flex justify-between gap-2">
                  <div>
                    <span className="font-medium text-[#1C1C1C]">
                      {it.quantity}× {it.name}
                    </span>
                    {it.selectedAddons.length > 0 && (
                      <p className="text-xs text-gray-500">
                        {it.selectedAddons.map((a) => a.optionName).join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold tabular-nums">{formatPHP(it.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-gray-100 space-y-1.5 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPHP(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span className="tabular-nums">{formatPHP(order.deliveryFee)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Promo ({order.promoCode})</span>
                  <span className="tabular-nums">-{formatPHP(order.discountAmount)}</span>
                </div>
              )}
              {order.tipAmount > 0 && (
                <div className="flex justify-between">
                  <span>Rider Tip</span>
                  <span className="tabular-nums">{formatPHP(order.tipAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm text-[#1C1C1C] pt-2 border-t border-gray-200">
                <span>Total ({order.paymentMethod})</span>
                <span className="tabular-nums">{formatPHP(order.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showRating && (
        <RatingModal
          order={order}
          onClose={() => setShowRating(false)}
          onSubmitted={(updated) => {
            setOrder(updated);
            setShowRating(false);
          }}
        />
      )}
    </div>
  );
}
