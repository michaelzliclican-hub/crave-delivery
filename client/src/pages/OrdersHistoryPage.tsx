import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, ArrowRight, Star } from 'lucide-react';
import { apiFetch, formatPHP, ORDER_STATUS_LABELS } from '../lib/api';
import { RatingModal } from '../components/RatingModal';
import type { Order } from '../types';

export function OrdersHistoryPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingOrder, setRatingOrder] = useState<Order | null>(null);

  useEffect(() => {
    apiFetch<{ orders: Order[] }>('/api/orders')
      .then((d) => setOrders(d.orders))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1C1C]">
            My Orders
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Track live deliveries and review past feasts.
          </p>
        </div>
        <Link
          to="/"
          className="px-4 py-2 rounded-xl bg-[#E23744] text-white text-sm font-semibold hover:bg-[#CB202D]"
        >
          Order Again
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-gray-200 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-3">
          <ClipboardList className="w-10 h-10 text-gray-300 mx-auto" />
          <h3 className="font-display font-bold text-lg">No orders yet</h3>
          <p className="text-sm text-gray-500">
            Browse Metro Manila’s top restaurants and place your first order!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const badge = ORDER_STATUS_LABELS[order.status] || {
              label: order.status,
              color: 'bg-gray-100 text-gray-800',
            };
            const isLive = !['DELIVERED', 'REJECTED'].includes(order.status);

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={order.restaurantCover}
                    alt={order.restaurantName}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-bold text-base text-[#1C1C1C]">
                        {order.restaurantName}
                      </h3>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${badge.color}`}>
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {order.orderCode} · {order.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                    </p>
                    <div className="text-xs font-semibold text-[#1C1C1C] mt-1.5 tabular-nums">
                      {formatPHP(order.totalAmount)} · {order.paymentMethod}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {order.status === 'DELIVERED' && !order.review && (
                    <button
                      onClick={() => setRatingOrder(order)}
                      className="px-3.5 py-2 rounded-xl border border-amber-400 bg-amber-50 text-amber-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      Rate
                    </button>
                  )}
                  <Link
                    to={`/orders/${order.id}`}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                      isLive
                        ? 'bg-[#E23744] text-white hover:bg-[#CB202D]'
                        : 'bg-gray-100 text-[#1C1C1C] hover:bg-gray-200'
                    }`}
                  >
                    {isLive ? 'Track Live' : 'View Details'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {ratingOrder && (
        <RatingModal
          order={ratingOrder}
          onClose={() => setRatingOrder(null)}
          onSubmitted={(updated) => {
            setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
            setRatingOrder(null);
          }}
        />
      )}
    </div>
  );
}
