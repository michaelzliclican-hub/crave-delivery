import { useCallback, useEffect, useState } from 'react';
import {
  ChefHat,
  Plus,
  Trash2,
  Star,
  TrendingUp,
  ShoppingBag,
  Check,
  X,
  Flame,
  PackageCheck,
} from 'lucide-react';
import { apiFetch, formatPHP, ORDER_STATUS_LABELS } from '../lib/api';
import { useSocket } from '../context/SocketContext';
import type { MenuItem, Order, Restaurant, ReviewItem } from '../types';

interface PartnerDashboardData {
  restaurants: Restaurant[];
  restaurant: Restaurant;
  stats: {
    totalOrders: number;
    activeOrders: number;
    revenue: number;
    ratingAvg: number;
    ratingCount: number;
  };
  orders: Order[];
  menu: MenuItem[];
  reviews: ReviewItem[];
}

export function PartnerDashboardPage() {
  const { socket } = useSocket();
  const [data, setData] = useState<PartnerDashboardData | null>(null);
  const [selectedRestId, setSelectedRestId] = useState<number | undefined>(undefined);
  const [tab, setTab] = useState<'orders' | 'menu' | 'overview'>('orders');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // New dish form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDish, setNewDish] = useState({
    category: 'House Specials',
    name: '',
    description: '',
    price: 250,
    isVeg: false,
    isBestseller: false,
  });

  const loadDashboard = useCallback(async (restId?: number) => {
    try {
      const qs = restId ? `?restaurantId=${restId}` : '';
      const res = await apiFetch<PartnerDashboardData>(`/api/partner/dashboard${qs}`);
      setData(res);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load partner dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(selectedRestId);
  }, [loadDashboard, selectedRestId]);

  useEffect(() => {
    if (!socket || !data?.restaurant) return;
    const restId = data.restaurant.id;
    socket.emit('join:restaurant', restId);

    const onRefresh = () => {
      loadDashboard(restId);
    };

    socket.on('order:new', onRefresh);
    socket.on('order:updated', onRefresh);

    return () => {
      socket.off('order:new', onRefresh);
      socket.off('order:updated', onRefresh);
    };
  }, [socket, data?.restaurant?.id, loadDashboard]);

  const handleOrderAction = async (
    orderId: number,
    action: 'ACCEPT' | 'REJECT' | 'PREPARING' | 'READY'
  ) => {
    let rejectionReason: string | undefined;
    if (action === 'REJECT') {
      rejectionReason =
        window.prompt('Reason for declining this order?', 'Item temporarily unavailable') ||
        'Kitchen at full capacity';
    }
    await apiFetch(`/api/partner/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ action, rejectionReason }),
    });
    loadDashboard(data?.restaurant.id);
  };

  const handleToggleStock = async (item: MenuItem) => {
    await apiFetch(`/api/partner/menu/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    loadDashboard(data?.restaurant.id);
  };

  const handleDeleteItem = async (itemId: number) => {
    if (!window.confirm('Remove this dish from your menu?')) return;
    await apiFetch(`/api/partner/menu/${itemId}`, { method: 'DELETE' });
    loadDashboard(data?.restaurant.id);
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    await apiFetch('/api/partner/menu', {
      method: 'POST',
      body: JSON.stringify({
        ...newDish,
        price: Number(newDish.price),
        restaurantId: data.restaurant.id,
      }),
    });
    setNewDish({
      category: 'House Specials',
      name: '',
      description: '',
      price: 250,
      isVeg: false,
      isBestseller: false,
    });
    setShowAddForm(false);
    loadDashboard(data.restaurant.id);
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-32 bg-gray-200 rounded-2xl" />
        <div className="h-64 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-red-600 font-semibold">
        {error || 'Unable to load partner dashboard'}
      </div>
    );
  }

  const activeOrders = data.orders.filter((o) => !['DELIVERED', 'REJECTED'].includes(o.status));
  const pastOrders = data.orders.filter((o) => ['DELIVERED', 'REJECTED'].includes(o.status));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Restaurant Partner Portal
            </div>
            <h1 className="font-display font-extrabold text-2xl text-[#1C1C1C]">
              {data.restaurant.name}
            </h1>
            <p className="text-xs text-gray-500">
              {data.restaurant.address}, {data.restaurant.city}
            </p>
          </div>
        </div>

        {data.restaurants.length > 1 && (
          <select
            value={data.restaurant.id}
            onChange={(e) => setSelectedRestId(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-semibold bg-white"
          >
            {data.restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500 font-medium">Active Queue</div>
          <div className="font-display font-extrabold text-2xl text-[#E23744] mt-1 tabular-nums">
            {data.stats.activeOrders}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500 font-medium flex items-center gap-1">
            <ShoppingBag className="w-3.5 h-3.5" /> Total Orders
          </div>
          <div className="font-display font-extrabold text-2xl text-[#1C1C1C] mt-1 tabular-nums">
            {data.stats.totalOrders}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Net Food Revenue
          </div>
          <div className="font-display font-extrabold text-2xl text-emerald-700 mt-1 tabular-nums">
            {formatPHP(data.stats.revenue)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500 font-medium flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-500" /> Avg Rating
          </div>
          <div className="font-display font-extrabold text-2xl text-[#1C1C1C] mt-1 tabular-nums">
            {data.stats.ratingAvg.toFixed(1)}{' '}
            <span className="text-xs font-normal text-gray-400">({data.stats.ratingCount})</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-3">
        {(
          [
            ['orders', `Live Orders (${activeOrders.length})`],
            ['menu', `Menu Manager (${data.menu.length})`],
            ['overview', `Reviews (${data.reviews.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              tab === key
                ? 'bg-[#E23744] text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Live Orders */}
      {tab === 'orders' && (
        <div className="space-y-6">
          {activeOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
              No active incoming orders right now. Orders placed by customers will appear here live!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeOrders.map((order) => {
                const badge = ORDER_STATUS_LABELS[order.status] || {
                  label: order.status,
                  color: 'bg-gray-100 text-gray-800',
                };
                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col justify-between gap-4 shadow-xs"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display font-bold text-lg text-[#1C1C1C]">
                            {order.orderCode}
                          </div>
                          <div className="text-xs text-gray-500">
                            {order.customerName} · {order.paymentMethod}
                          </div>
                        </div>
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${badge.color}`}>
                          {badge.label}
                        </span>
                      </div>

                      <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-sm">
                        {order.items.map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span>
                              <b>{it.quantity}×</b> {it.name}
                              {it.selectedAddons.length > 0 && (
                                <span className="block text-xs text-gray-500">
                                  {it.selectedAddons.map((a) => a.optionName).join(', ')}
                                </span>
                              )}
                            </span>
                            <span className="font-semibold tabular-nums">
                              {formatPHP(it.lineTotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Kitchen: <b>{order.kitchenStatus}</b></span>
                        <span>Rider: <b>{order.riderName || 'Unassigned'}</b></span>
                      </div>
                    </div>

                    {/* Kitchen Action Buttons */}
                    <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100">
                      {order.status === 'PLACED' && (
                        <>
                          <button
                            onClick={() => handleOrderAction(order.id, 'ACCEPT')}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Check className="w-4 h-4" /> Accept Order
                          </button>
                          <button
                            onClick={() => handleOrderAction(order.id, 'REJECT')}
                            className="py-2.5 px-3 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-4 h-4" /> Decline
                          </button>
                        </>
                      )}

                      {order.kitchenStatus === 'ACCEPTED' && (
                        <button
                          onClick={() => handleOrderAction(order.id, 'PREPARING')}
                          className="w-full py-2.5 px-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Flame className="w-4 h-4" /> Start Preparing
                        </button>
                      )}

                      {order.kitchenStatus === 'PREPARING' && (
                        <button
                          onClick={() => handleOrderAction(order.id, 'READY')}
                          className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <PackageCheck className="w-4 h-4" /> Mark Ready for Pickup
                        </button>
                      )}

                      {order.kitchenStatus === 'READY' && (
                        <div className="w-full py-2 text-center text-xs font-semibold text-indigo-700 bg-indigo-50 rounded-xl">
                          Ready for Rider Pickup
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {pastOrders.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display font-bold text-base text-gray-700">Recent Past Orders</h3>
              <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
                {pastOrders.slice(0, 8).map((o) => (
                  <div key={o.id} className="p-4 flex items-center justify-between text-sm">
                    <div>
                      <span className="font-bold">{o.orderCode}</span> · {o.customerName}
                      <span className="text-xs text-gray-500 block">
                        {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="font-bold tabular-nums">{formatPHP(o.subtotal)}</div>
                      <div className="text-xs text-gray-500">{o.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Menu Manager */}
      {tab === 'menu' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowAddForm((v) => !v)}
              className="px-4 py-2.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {showAddForm ? 'Cancel' : 'Add New Dish'}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateDish}
              className="bg-white rounded-2xl border border-gray-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Dish Name</label>
                <input
                  required
                  value={newDish.name}
                  onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
                  placeholder="Crispy Lechon Kawali"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                  <input
                    required
                    value={newDish.category}
                    onChange={(e) => setNewDish({ ...newDish, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Price (₱)</label>
                  <input
                    type="number"
                    min={20}
                    required
                    value={newDish.price}
                    onChange={(e) => setNewDish({ ...newDish, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <input
                  value={newDish.description}
                  onChange={(e) => setNewDish({ ...newDish, description: e.target.value })}
                  placeholder="Short appetizing description..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                />
              </div>
              <div className="flex items-center gap-5 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDish.isVeg}
                    onChange={(e) => setNewDish({ ...newDish, isVeg: e.target.checked })}
                  />
                  Vegetarian
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDish.isBestseller}
                    onChange={(e) => setNewDish({ ...newDish, isBestseller: e.target.checked })}
                  />
                  Bestseller
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                >
                  Save Dish
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
            {data.menu.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#1C1C1C] truncate">{item.name}</div>
                    <div className="text-xs text-gray-500">
                      {item.category} · <span className="font-bold">{formatPHP(item.price)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={() => handleToggleStock(item)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      item.isAvailable
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {item.isAvailable ? 'In Stock' : 'Sold Out'}
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Customer Reviews */}
      {tab === 'overview' && (
        <div className="space-y-3">
          {data.reviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
              No customer reviews yet.
            </div>
          ) : (
            data.reviews.map((rv) => (
              <div key={rv.id} className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{rv.customerName}</span>
                  <span className="bg-emerald-600 text-white text-xs font-bold px-2 py-0.5 rounded-lg flex items-center gap-1">
                    {rv.restaurantRating} <Star className="w-3 h-3 fill-white" />
                  </span>
                </div>
                {rv.comment && <p className="text-sm text-gray-600">{rv.comment}</p>}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
