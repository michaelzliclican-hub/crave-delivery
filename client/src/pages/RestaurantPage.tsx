import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Star,
  Clock,
  MapPin,
  ArrowLeft,
  Plus,
  Flame,
  Leaf,
  ShoppingBag,
  MessageSquare,
} from 'lucide-react';
import { apiFetch, formatPHP } from '../lib/api';
import { useCart } from '../context/CartContext';
import { CustomizationModal } from '../components/CustomizationModal';
import type { MenuItem, Restaurant, ReviewItem, SelectedAddon } from '../types';

export function RestaurantPage() {
  const { id } = useParams();
  const { addItem, itemCount, subtotal, setDrawerOpen } = useCart();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState<'menu' | 'reviews'>('menu');
  const [vegOnly, setVegOnly] = useState(false);
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<{ restaurant: Restaurant; menu: MenuItem[]; reviews: ReviewItem[] }>(
      `/api/restaurants/${id}`
    )
      .then((d) => {
        setRestaurant(d.restaurant);
        setMenu(d.menu);
        setReviews(d.reviews);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load restaurant'))
      .finally(() => setLoading(false));
  }, [id]);

  const groupedMenu = useMemo(() => {
    const filtered = menu.filter((m) => {
      if (vegOnly && !m.isVeg) return false;
      if (bestsellerOnly && !m.isBestseller) return false;
      return true;
    });
    const map = new Map<string, MenuItem[]>();
    for (const item of filtered) {
      const list = map.get(item.category) || [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [menu, vegOnly, bestsellerOnly]);

  const handleAddClick = (item: MenuItem) => {
    if (!restaurant || !item.isAvailable) return;
    if (item.customizationGroups && item.customizationGroups.length > 0) {
      setCustomizingItem(item);
    } else {
      addItem(restaurant, item, [], [], 1);
    }
  };

  const handleConfirmCustom = (
    addons: SelectedAddon[],
    optionIds: string[],
    quantity: number
  ) => {
    if (!restaurant || !customizingItem) return;
    addItem(restaurant, customizingItem, addons, optionIds, quantity);
    setCustomizingItem(null);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-64 bg-gray-200 rounded-3xl" />
        <div className="h-8 bg-gray-200 rounded w-1/3" />
        <div className="h-32 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-red-600 font-semibold">{error || 'Restaurant not found'}</p>
        <Link to="/" className="inline-block mt-4 text-sm font-semibold text-[#E23744] underline">
          Back to Explore
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-[#E23744] mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to restaurants
      </Link>

      {/* Restaurant Hero */}
      <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm">
        <div className="relative h-56 sm:h-72">
          <img
            src={restaurant.coverImage}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 text-white flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {restaurant.cuisines.map((c) => (
                  <span
                    key={c}
                    className="text-[11px] font-semibold bg-white/20 backdrop-blur px-2.5 py-0.5 rounded-full"
                  >
                    {c}
                  </span>
                ))}
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-4xl tracking-tight">
                {restaurant.name}
              </h1>
              <p className="text-white/85 text-sm mt-1 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 shrink-0" />
                {restaurant.address}, {restaurant.city}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-emerald-600 px-3 py-1.5 rounded-xl text-center shadow">
                <div className="flex items-center gap-1 font-bold text-base tabular-nums">
                  {restaurant.ratingAvg.toFixed(1)}
                  <Star className="w-4 h-4 fill-white" />
                </div>
                <div className="text-[10px] text-white/90">{restaurant.ratingCount} ratings</div>
              </div>
              <div className="bg-white/15 backdrop-blur px-3 py-2 rounded-xl text-xs font-semibold">
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {restaurant.prepTimeMin}–{restaurant.prepTimeMin + 10} min
                </div>
                <div className="text-white/80 mt-0.5">
                  Delivery {formatPHP(restaurant.deliveryFee)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs & Quick Filters */}
        <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('menu')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'menu'
                  ? 'bg-[#E23744] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Order Online ({menu.length})
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'reviews'
                  ? 'bg-[#E23744] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Reviews ({reviews.length})
            </button>
          </div>

          {activeTab === 'menu' && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setBestsellerOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1 cursor-pointer ${
                  bestsellerOnly
                    ? 'bg-amber-50 border-amber-500 text-amber-700'
                    : 'border-gray-200 text-gray-600'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Bestsellers
              </button>
              <button
                onClick={() => setVegOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1 cursor-pointer ${
                  vegOnly
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                    : 'border-gray-200 text-gray-600'
                }`}
              >
                <Leaf className="w-3.5 h-3.5" />
                Veg Only
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Menu or Reviews */}
      {activeTab === 'menu' ? (
        <div className="mt-8 space-y-8">
          {groupedMenu.map(([category, items]) => (
            <section key={category}>
              <h2 className="font-display font-bold text-xl text-[#1C1C1C] mb-4 flex items-center gap-2">
                {category}
                <span className="text-xs font-semibold text-gray-400">({items.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`bg-white rounded-2xl border border-gray-200 p-4 flex gap-4 justify-between transition-shadow hover:shadow-md ${
                      !item.isAvailable ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span
                            className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center ${
                              item.isVeg ? 'border-emerald-600' : 'border-red-600'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                              }`}
                            />
                          </span>
                          {item.isBestseller && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                              Bestseller
                            </span>
                          )}
                          {!item.isAvailable && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
                              Sold Out
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-base text-[#1C1C1C] leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-base text-[#1C1C1C] tabular-nums">
                            {formatPHP(item.price)}
                          </span>
                          {item.customizationGroups.length > 0 && (
                            <span className="block text-[10px] text-gray-400 font-medium">
                              Customizable
                            </span>
                          )}
                        </div>
                        <button
                          disabled={!item.isAvailable}
                          onClick={() => handleAddClick(item)}
                          className="px-3.5 py-2 rounded-xl border border-[#E23744] text-[#E23744] hover:bg-[#E23744] hover:text-white font-semibold text-xs flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {item.customizationGroups.length > 0 ? 'Customize' : 'Add'}
                        </button>
                      </div>
                    </div>

                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        loading="lazy"
                        className="w-28 h-28 rounded-xl object-cover shrink-0 bg-gray-100"
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
              No reviews yet. Be the first to order and rate {restaurant.name}!
            </div>
          ) : (
            reviews.map((rv) => (
              <div
                key={rv.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm text-[#1C1C1C]">{rv.customerName}</div>
                  <span className="bg-emerald-600 text-white text-xs font-bold px-2 py-0.5 rounded-lg flex items-center gap-1">
                    {rv.restaurantRating}
                    <Star className="w-3 h-3 fill-white" />
                  </span>
                </div>
                {rv.comment && <p className="text-sm text-gray-600 leading-relaxed">{rv.comment}</p>}
                <div className="text-[11px] text-gray-400">
                  {new Date(rv.createdAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Floating Cart Bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl">
          <button
            onClick={() => setDrawerOpen(true)}
            className="w-full bg-[#E23744] hover:bg-[#CB202D] text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="bg-white/20 px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
              <span className="font-bold text-base tabular-nums">{formatPHP(subtotal)}</span>
            </div>
            <span className="font-semibold text-sm flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4" />
              View Cart
            </span>
          </button>
        </div>
      )}

      {customizingItem && (
        <CustomizationModal
          item={customizingItem}
          onClose={() => setCustomizingItem(null)}
          onConfirm={handleConfirmCustom}
        />
      )}
    </div>
  );
}
