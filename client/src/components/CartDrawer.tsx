import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatPHP } from '../lib/api';

export function CartDrawer() {
  const {
    drawerOpen,
    setDrawerOpen,
    restaurant,
    items,
    subtotal,
    deliveryFee,
    promoDiscount,
    grandTotal,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  const handleCheckout = () => {
    setDrawerOpen(false);
    if (!user) {
      navigate('/auth?redirect=/checkout');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={() => setDrawerOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10">
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-lg text-[#1C1C1C]">Your Cart</h2>
            {restaurant && (
              <p className="text-xs text-gray-500">Ordering from {restaurant.name}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs text-gray-500 hover:text-[#E23744] font-medium cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              onClick={() => setDrawerOpen(false)}
              className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="font-display font-bold text-lg text-[#1C1C1C]">Your cart is empty</h3>
            <p className="text-sm text-gray-500 mt-1 max-w-xs">
              Explore Metro Manila’s best restaurants and add your favorite dishes to get started.
            </p>
            <button
              onClick={() => {
                setDrawerOpen(false);
                navigate('/');
              }}
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#E23744] text-white text-sm font-semibold hover:bg-[#CB202D] cursor-pointer"
            >
              Browse Restaurants
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.map((entry) => (
                <div
                  key={entry.key}
                  className="p-3.5 rounded-xl border border-gray-200 bg-white flex gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-sm text-[#1C1C1C] truncate">
                        {entry.menuItem.name}
                      </h4>
                      <button
                        onClick={() => removeItem(entry.key)}
                        className="text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {entry.selectedAddons.length > 0 && (
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        {entry.selectedAddons.map((a) => a.optionName).join(' · ')}
                      </p>
                    )}
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="font-semibold text-sm text-[#1C1C1C] tabular-nums">
                        {formatPHP(entry.unitTotal * entry.quantity)}
                      </span>
                      <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-1.5 py-0.5">
                        <button
                          onClick={() => updateQuantity(entry.key, -1)}
                          className="p-1 text-gray-600 hover:text-[#E23744] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(entry.key, 1)}
                          className="p-1 text-gray-600 hover:text-[#E23744] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-5 border-t border-gray-200 bg-gray-50 space-y-3">
              <div className="space-y-1.5 text-sm">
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
                    <span>Promo Discount</span>
                    <span className="tabular-nums">-{formatPHP(promoDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-base text-[#1C1C1C] pt-2 border-t border-gray-200">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatPHP(grandTotal)}</span>
                </div>
              </div>

              <button
                onClick={handleCheckout}
                className="w-full py-3.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
