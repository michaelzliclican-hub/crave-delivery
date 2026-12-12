import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Tag,
  Wallet,
  CreditCard,
  Banknote,
  HeartHandshake,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatPHP, METRO_MANILA_PRESETS } from '../lib/api';
import type { Order, PromoCode } from '../types';

const TIP_PRESETS = [0, 20, 40, 60, 100];

const PAYMENT_OPTIONS = [
  { id: 'GCASH', label: 'GCash (Mock)', sub: 'Instant e-wallet payment', icon: Wallet },
  { id: 'MAYA', label: 'Maya (Mock)', sub: 'Zero-fee digital wallet', icon: Wallet },
  { id: 'CARD', label: 'Credit / Debit Card', sub: 'Visa · Mastercard · JCB', icon: CreditCard },
  { id: 'COD', label: 'Cash on Delivery', sub: 'Pay rider in PHP upon arrival', icon: Banknote },
] as const;

export function CheckoutPage() {
  const { user } = useAuth();
  const {
    restaurant,
    items,
    subtotal,
    deliveryFee,
    promoCode,
    promoDiscount,
    tipAmount,
    grandTotal,
    applyPromo,
    setTipAmount,
    clearCart,
  } = useCart();
  const navigate = useNavigate();

  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [address, setAddress] = useState(METRO_MANILA_PRESETS[0].address);
  const [lat, setLat] = useState(METRO_MANILA_PRESETS[0].lat);
  const [lng, setLng] = useState(METRO_MANILA_PRESETS[0].lng);

  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'GCASH' | 'MAYA' | 'CARD'>('GCASH');
  const [promoInput, setPromoInput] = useState(promoCode || '');
  const [promoMsg, setPromoMsg] = useState('');
  const [promoErr, setPromoErr] = useState('');
  const [availablePromos, setAvailablePromos] = useState<PromoCode[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ promos: PromoCode[] }>('/api/restaurants/promos/active')
      .then((d) => setAvailablePromos(d.promos))
      .catch(() => {});
  }, []);

  if (!user || user.role !== 'customer') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="font-display font-bold text-2xl">Sign in as a Customer to Checkout</h2>
        <p className="text-sm text-gray-500">
          Switch to the Customer demo account or create a customer account to place an order.
        </p>
        <Link
          to="/auth?redirect=/checkout"
          className="inline-block px-5 py-2.5 rounded-xl bg-[#E23744] text-white font-semibold text-sm"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  if (!restaurant || items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="font-display font-bold text-2xl">Your cart is empty</h2>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 rounded-xl bg-[#E23744] text-white font-semibold text-sm"
        >
          Browse Restaurants
        </Link>
      </div>
    );
  }

  const selectPreset = (idx: number) => {
    setSelectedPresetIdx(idx);
    const p = METRO_MANILA_PRESETS[idx];
    setAddress(p.address);
    setLat(p.lat);
    setLng(p.lng);
  };

  const handleApplyPromo = async (codeToTry?: string) => {
    const code = (codeToTry ?? promoInput).trim().toUpperCase();
    if (!code) return;
    setPromoErr('');
    setPromoMsg('');
    try {
      const res = await apiFetch<{ valid: boolean; code: string; discountAmount: number; description: string }>(
        '/api/restaurants/promos/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code, subtotal }),
        }
      );
      applyPromo(res.code, res.discountAmount);
      setPromoInput(res.code);
      setPromoMsg(`Applied ${res.code} — you save ${formatPHP(res.discountAmount)}!`);
    } catch (err) {
      applyPromo(null, 0);
      setPromoErr(err instanceof Error ? err.message : 'Invalid promo code');
    }
  };

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          restaurantId: restaurant.id,
          deliveryAddress: address,
          deliveryLat: lat,
          deliveryLng: lng,
          promoCode,
          tipAmount,
          paymentMethod,
          items: items.map((it) => ({
            menuItemId: it.menuItem.id,
            quantity: it.quantity,
            selectedOptionIds: it.selectedOptionIds,
          })),
        }),
      });
      clearCart();
      navigate(`/orders/${res.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <Link
        to={`/restaurant/${restaurant.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-[#E23744] mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to {restaurant.name}
      </Link>

      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1C1C] mb-6">
        Checkout
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Address, Promo, Tip, Payment */}
        <div className="lg:col-span-7 space-y-5">
          {/* Delivery Address */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#E23744]" />
              <h2 className="font-display font-bold text-base">Delivery Address (Metro Manila)</h2>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {METRO_MANILA_PRESETS.map((p, idx) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => selectPreset(idx)}
                  className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    selectedPresetIdx === idx
                      ? 'border-[#E23744] bg-[#E23744]/5 text-[#E23744]'
                      : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, building, floor / unit..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-[#E23744]"
            />
          </div>

          {/* Promo Code */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Tag className="w-5 h-5 text-[#E23744]" />
              <h2 className="font-display font-bold text-base">Promo Code</h2>
            </div>

            <div className="flex gap-2">
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. CRAVE20)"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm font-mono uppercase focus:outline-none focus:border-[#E23744]"
              />
              <button
                type="button"
                onClick={() => handleApplyPromo()}
                className="px-4 py-2.5 rounded-xl bg-[#1C1C1C] hover:bg-black text-white text-sm font-semibold cursor-pointer"
              >
                Apply
              </button>
            </div>

            {promoMsg && (
              <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                {promoMsg}
              </p>
            )}
            {promoErr && <p className="text-xs font-semibold text-red-600">{promoErr}</p>}

            <div className="flex flex-wrap gap-2 pt-1">
              {availablePromos.map((p) => (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => handleApplyPromo(p.code)}
                  className="text-xs px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-[#E23744]/10 hover:text-[#E23744] font-medium transition-colors cursor-pointer"
                >
                  <span className="font-mono font-bold">{p.code}</span> · {p.description}
                </button>
              ))}
            </div>
          </div>

          {/* Rider Tip */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-[#E23744]" />
                <h2 className="font-display font-bold text-base">Tip your Delivery Rider</h2>
              </div>
              <span className="text-xs text-gray-500">100% goes to your rider</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {TIP_PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTipAmount(amt)}
                  className={`px-4 py-2 rounded-xl border text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                    tipAmount === amt
                      ? 'border-[#E23744] bg-[#E23744] text-white'
                      : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {amt === 0 ? 'No Tip' : formatPHP(amt)}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <h2 className="font-display font-bold text-base">Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                      active
                        ? 'border-[#E23744] bg-[#E23744]/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 mt-0.5 ${active ? 'text-[#E23744]' : 'text-gray-400'}`}
                    />
                    <div>
                      <div className="text-sm font-semibold text-[#1C1C1C]">{opt.label}</div>
                      <div className="text-xs text-gray-500">{opt.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right column: Order Summary */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-5 space-y-4 sticky top-20">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
            <img
              src={restaurant.coverImage}
              alt={restaurant.name}
              className="w-12 h-12 rounded-xl object-cover"
            />
            <div>
              <h3 className="font-display font-bold text-base text-[#1C1C1C]">
                {restaurant.name}
              </h3>
              <p className="text-xs text-gray-500">{restaurant.city}</p>
            </div>
          </div>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {items.map((it) => (
              <div key={it.key} className="flex justify-between gap-3 text-sm">
                <div>
                  <span className="font-semibold text-[#1C1C1C]">
                    {it.quantity}× {it.menuItem.name}
                  </span>
                  {it.selectedAddons.length > 0 && (
                    <p className="text-xs text-gray-500">
                      {it.selectedAddons.map((a) => a.optionName).join(', ')}
                    </p>
                  )}
                </div>
                <span className="font-semibold tabular-nums shrink-0">
                  {formatPHP(it.unitTotal * it.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-gray-100 space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Item Subtotal</span>
              <span className="tabular-nums">{formatPHP(subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Delivery Fee</span>
              <span className="tabular-nums">{formatPHP(deliveryFee)}</span>
            </div>
            {promoDiscount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Promo ({promoCode})</span>
                <span className="tabular-nums">-{formatPHP(promoDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Rider Tip</span>
              <span className="tabular-nums">{formatPHP(tipAmount)}</span>
            </div>
            <div className="flex justify-between font-display font-extrabold text-lg text-[#1C1C1C] pt-3 border-t border-gray-200">
              <span>To Pay</span>
              <span className="tabular-nums">{formatPHP(grandTotal)}</span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-medium">{error}</div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handlePlaceOrder}
            className="w-full py-3.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer tabular-nums"
          >
            {submitting ? 'Placing Order...' : `Place Order · ${formatPHP(grandTotal)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
