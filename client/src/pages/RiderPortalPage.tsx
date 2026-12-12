import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bike,
  MapPin,
  Navigation,
  Power,
  Star,
  Wallet,
  CheckCircle2,
  Play,
  Square,
} from 'lucide-react';
import { apiFetch, formatPHP, ORDER_STATUS_LABELS } from '../lib/api';
import { useSocket } from '../context/SocketContext';
import { LiveTrackingMap } from '../components/LiveTrackingMap';
import type { Order } from '../types';

interface RiderDashboardData {
  isOnline: boolean;
  activeOrder: Order | null;
  availableJobs: Order[];
  completedOrders: Order[];
  earnings: {
    completedCount: number;
    baseEarnings: number;
    tips: number;
    totalEarnings: number;
    averageRating: number;
    ratingCount: number;
  };
}

export function RiderPortalPage() {
  const { socket } = useSocket();
  const [data, setData] = useState<RiderDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [simulating, setSimulating] = useState(false);
  const simProgressRef = useRef(0);
  const simIntervalRef = useRef<number | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiFetch<RiderDashboardData>('/api/rider/dashboard');
      setData(res);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load rider portal');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('join:riders');

    const refresh = () => loadDashboard();
    socket.on('delivery:available', refresh);
    socket.on('delivery:claimed', refresh);
    socket.on('order:updated', refresh);

    return () => {
      socket.emit('leave:riders');
      socket.off('delivery:available', refresh);
      socket.off('delivery:claimed', refresh);
      socket.off('order:updated', refresh);
    };
  }, [socket, loadDashboard]);

  useEffect(() => {
    return () => {
      if (simIntervalRef.current) window.clearInterval(simIntervalRef.current);
    };
  }, []);

  const toggleOnline = async () => {
    if (!data) return;
    await apiFetch('/api/rider/availability', {
      method: 'PATCH',
      body: JSON.stringify({ isOnline: !data.isOnline }),
    });
    loadDashboard();
  };

  const claimJob = async (orderId: number) => {
    setError('');
    try {
      await apiFetch(`/api/rider/orders/${orderId}/claim`, { method: 'POST' });
      simProgressRef.current = 0;
      loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to claim delivery');
    }
  };

  const updateDeliveryStatus = async (
    orderId: number,
    status: 'ARRIVED_AT_RESTAURANT' | 'PICKED_UP' | 'DELIVERED'
  ) => {
    setError('');
    try {
      if (status === 'DELIVERED' && simIntervalRef.current) {
        window.clearInterval(simIntervalRef.current);
        simIntervalRef.current = null;
        setSimulating(false);
      }
      await apiFetch(`/api/rider/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status');
    }
  };

  const stepGpsAlongRoute = async (order: Order) => {
    const nextProgress = Math.min(1, simProgressRef.current + 0.2);
    simProgressRef.current = nextProgress;
    const lat = order.restaurantLat + (order.deliveryLat - order.restaurantLat) * nextProgress;
    const lng = order.restaurantLng + (order.deliveryLng - order.restaurantLng) * nextProgress;

    await apiFetch(`/api/rider/orders/${order.id}/location`, {
      method: 'POST',
      body: JSON.stringify({ lat, lng, progress: nextProgress }),
    });
    setData((prev) =>
      prev && prev.activeOrder
        ? { ...prev, activeOrder: { ...prev.activeOrder, riderLat: lat, riderLng: lng } }
        : prev
    );
  };

  const toggleAutoSimulate = (order: Order) => {
    if (simulating) {
      if (simIntervalRef.current) window.clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
      setSimulating(false);
      return;
    }

    setSimulating(true);
    simIntervalRef.current = window.setInterval(async () => {
      if (simProgressRef.current >= 1) {
        if (simIntervalRef.current) window.clearInterval(simIntervalRef.current);
        simIntervalRef.current = null;
        setSimulating(false);
        return;
      }
      await stepGpsAlongRoute(order);
    }, 1500);
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-28 bg-gray-200 rounded-2xl" />
        <div className="h-64 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-red-600 font-semibold">
        {error || 'Unable to load rider portal'}
      </div>
    );
  }

  const active = data.activeOrder;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header + Online Switch */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
            <Bike className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-700">
              Delivery Rider Portal
            </div>
            <h1 className="font-display font-extrabold text-2xl text-[#1C1C1C]">
              Metro Manila Dispatch
            </h1>
          </div>
        </div>

        <button
          onClick={toggleOnline}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer ${
            data.isOnline
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
          }`}
        >
          <Power className="w-4 h-4" />
          {data.isOnline ? 'Online · Accepting Jobs' : 'Offline · Go Online'}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      {/* Earnings KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500 font-medium flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" /> Total Earnings
          </div>
          <div className="font-display font-extrabold text-2xl text-emerald-700 mt-1 tabular-nums">
            {formatPHP(data.earnings.totalEarnings)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500 font-medium">Tips Earned</div>
          <div className="font-display font-extrabold text-2xl text-[#E23744] mt-1 tabular-nums">
            {formatPHP(data.earnings.tips)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Completed
          </div>
          <div className="font-display font-extrabold text-2xl text-[#1C1C1C] mt-1 tabular-nums">
            {data.earnings.completedCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="text-xs text-gray-500 font-medium flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-500" /> Rider Rating
          </div>
          <div className="font-display font-extrabold text-2xl text-[#1C1C1C] mt-1 tabular-nums">
            {data.earnings.averageRating.toFixed(1)}
          </div>
        </div>
      </div>

      {/* Active Delivery Mission */}
      {active && (
        <div className="bg-white rounded-2xl border-2 border-[#E23744] p-5 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#E23744]">
                Active Delivery · {active.orderCode}
              </span>
              <h2 className="font-display font-bold text-xl text-[#1C1C1C]">
                {active.restaurantName} → {active.customerName}
              </h2>
            </div>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full ${
                ORDER_STATUS_LABELS[active.status]?.color || 'bg-gray-100 text-gray-800'
              }`}
            >
              {ORDER_STATUS_LABELS[active.status]?.label || active.status}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <LiveTrackingMap
                restaurantLat={active.restaurantLat}
                restaurantLng={active.restaurantLng}
                restaurantName={active.restaurantName}
                deliveryLat={active.deliveryLat}
                deliveryLng={active.deliveryLng}
                deliveryAddress={active.deliveryAddress}
                riderLat={active.riderLat}
                riderLng={active.riderLng}
                riderName="You"
                heightClass="h-[340px]"
              />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="space-y-3 text-sm">
                <div className="p-3.5 rounded-xl bg-gray-50 space-y-1">
                  <div className="text-xs font-bold text-gray-400 uppercase">Pickup</div>
                  <div className="font-semibold text-[#1C1C1C]">{active.restaurantName}</div>
                  <div className="text-xs text-gray-500">{active.restaurantAddress}</div>
                  <div className="text-xs font-semibold text-indigo-700 mt-1">
                    Kitchen Status: {active.kitchenStatus}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 space-y-1">
                  <div className="text-xs font-bold text-gray-400 uppercase">Drop-off</div>
                  <div className="font-semibold text-[#1C1C1C]">{active.customerName}</div>
                  <div className="text-xs text-gray-500">{active.deliveryAddress}</div>
                  <div className="text-xs text-gray-500">{active.customerPhone}</div>
                </div>
              </div>

              <div className="space-y-2.5">
                {active.status === 'RIDER_ASSIGNED' && (
                  <button
                    onClick={() => updateDeliveryStatus(active.id, 'ARRIVED_AT_RESTAURANT')}
                    className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
                  >
                    Arrived at Restaurant
                  </button>
                )}

                {(active.status === 'ARRIVED_AT_RESTAURANT' ||
                  active.status === 'RIDER_ASSIGNED') && (
                  <button
                    onClick={() => updateDeliveryStatus(active.id, 'PICKED_UP')}
                    disabled={active.kitchenStatus !== 'READY'}
                    className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm disabled:opacity-40 cursor-pointer"
                  >
                    {active.kitchenStatus === 'READY'
                      ? 'Confirm Pickup & Start Delivery'
                      : 'Waiting for Kitchen to Mark Ready'}
                  </button>
                )}

                {active.status === 'PICKED_UP' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => toggleAutoSimulate(active)}
                        className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                          simulating
                            ? 'bg-gray-900 text-white'
                            : 'bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100'
                        }`}
                      >
                        {simulating ? (
                          <>
                            <Square className="w-3.5 h-3.5" /> Stop GPS Sim
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Auto-Simulate GPS
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => stepGpsAlongRoute(active)}
                        className="py-2.5 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" /> Step GPS +20%
                      </button>
                    </div>

                    <button
                      onClick={() => updateDeliveryStatus(active.id, 'DELIVERED')}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                    >
                      Mark Delivered
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Available Delivery Jobs */}
      <div className="space-y-3">
        <h2 className="font-display font-bold text-lg text-[#1C1C1C]">
          Available Delivery Jobs ({data.availableJobs.length})
        </h2>

        {data.availableJobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
            No open delivery jobs right now. Accepted restaurant orders will appear here live!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.availableJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-mono font-bold text-gray-400">
                        {job.orderCode}
                      </span>
                      <h3 className="font-display font-bold text-base text-[#1C1C1C]">
                        {job.restaurantName}
                      </h3>
                    </div>
                    <div className="text-right">
                      <div className="font-display font-extrabold text-lg text-emerald-700 tabular-nums">
                        {formatPHP(job.totalPayout || job.deliveryFee)}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {job.tipAmount > 0 ? `Includes ${formatPHP(job.tipAmount)} tip` : 'Base payout'}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-gray-600 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0" />
                      <span>Pickup: {job.restaurantAddress}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>Drop-off: {job.deliveryAddress}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-xs font-semibold text-gray-500 tabular-nums">
                    {job.distanceKm ?? 2.4} km · Kitchen: {job.kitchenStatus}
                  </span>
                  <button
                    disabled={Boolean(active) || !data.isOnline}
                    onClick={() => claimJob(job.id)}
                    className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Accept Delivery
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
