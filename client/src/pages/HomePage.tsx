import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Star,
  Clock,
  Sparkles,
  Leaf,
  Tag,
  SlidersHorizontal,
  MapPin,
} from 'lucide-react';
import { apiFetch, formatPHP } from '../lib/api';
import type { PromoCode, Restaurant } from '../types';

const CUISINES = [
  { id: 'All', label: 'All Cuisines', emoji: '🍽️' },
  { id: 'Filipino', label: 'Filipino', emoji: '🥘' },
  { id: 'Japanese', label: 'Japanese', emoji: '🍜' },
  { id: 'Pizza', label: 'Pizza', emoji: '🍕' },
  { id: 'Korean', label: 'Korean', emoji: '🍗' },
  { id: 'Cafe', label: 'Cafe & Brunch', emoji: '🥐' },
  { id: 'Healthy', label: 'Healthy', emoji: '🥗' },
];

export function HomePage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('All');
  const [topRated, setTopRated] = useState(false);
  const [fastDelivery, setFastDelivery] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [sort, setSort] = useState('recommended');

  useEffect(() => {
    apiFetch<{ promos: PromoCode[] }>('/api/restaurants/promos/active')
      .then((d) => setPromos(d.promos))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (cuisine !== 'All') params.set('cuisine', cuisine);
    if (topRated) params.set('minRating', '4.7');
    if (fastDelivery) params.set('fastDelivery', 'true');
    if (vegOnly) params.set('vegOnly', 'true');
    if (sort !== 'recommended') params.set('sort', sort);

    setLoading(true);
    const timer = setTimeout(() => {
      apiFetch<{ restaurants: Restaurant[] }>(`/api/restaurants?${params.toString()}`)
        .then((d) => setRestaurants(d.restaurants))
        .finally(() => setLoading(false));
    }, 150);

    return () => clearTimeout(timer);
  }, [search, cuisine, topRated, fastDelivery, vegOnly, sort]);

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#1C1C1C] via-[#2B1417] to-[#E23744] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 backdrop-blur px-3 py-1 rounded-full mb-4">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Delivering hot across BGC, Makati, Ortigas & QC</span>
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight leading-[1.1]">
              Discover the best food in Metro Manila.
            </h1>
            <p className="text-white/80 text-sm sm:text-base mt-3">
              From crispy sisig and 18-hour tonkotsu ramen to 48-hour sourdough pizza — tracked live
              from kitchen to your doorstep.
            </p>

            {/* Search Bar */}
            <div className="mt-6 bg-white rounded-2xl p-1.5 shadow-xl flex items-center gap-2">
              <Search className="w-5 h-5 text-gray-400 ml-3 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for sisig, ramen, pizza, or a restaurant..."
                className="flex-1 py-2.5 px-1 text-sm text-[#1C1C1C] placeholder:text-gray-400 focus:outline-none"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="text-xs font-semibold text-gray-400 hover:text-gray-600 px-2 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Active Promo Strip */}
          {promos.length > 0 && (
            <div className="mt-6 flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {promos.map((p) => (
                <div
                  key={p.code}
                  className="shrink-0 flex items-center gap-2.5 bg-white/10 backdrop-blur border border-white/15 rounded-xl px-3.5 py-2 text-xs"
                >
                  <Tag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="font-mono font-bold text-white">{p.code}</span>
                  <span className="text-white/80">{p.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Cuisine Pills */}
        <div>
          <h2 className="font-display font-bold text-lg text-[#1C1C1C] mb-3">
            Inspiration for your next meal
          </h2>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {CUISINES.map((c) => {
              const active = cuisine === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setCuisine(c.id)}
                  className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#E23744] text-white border-[#E23744] shadow-sm'
                      : 'bg-white text-[#1C1C1C] border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <span>{c.emoji}</span>
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-y border-gray-200">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters:
            </span>
            <button
              onClick={() => setTopRated((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                topRated
                  ? 'bg-[#E23744]/10 border-[#E23744] text-[#E23744]'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              ★ Rating 4.7+
            </button>
            <button
              onClick={() => setFastDelivery((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                fastDelivery
                  ? 'bg-[#E23744]/10 border-[#E23744] text-[#E23744]'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              ⚡ Under 22 mins
            </button>
            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors flex items-center gap-1 cursor-pointer ${
                vegOnly
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Leaf className="w-3.5 h-3.5" />
              Veg Options
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500 font-medium">Sort by:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 font-semibold text-[#1C1C1C] focus:outline-none focus:border-[#E23744]"
            >
              <option value="recommended">Recommended</option>
              <option value="rating">Highest Rated</option>
              <option value="delivery_time">Fastest Delivery</option>
              <option value="price_low">Cost: Low to High</option>
              <option value="price_high">Cost: High to Low</option>
            </select>
          </div>
        </div>

        {/* Restaurant Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl overflow-hidden border border-gray-200 animate-pulse"
              >
                <div className="h-48 bg-gray-200" />
                <div className="p-4 space-y-3">
                  <div className="h-5 bg-gray-200 rounded w-2/3" />
                  <div className="h-4 bg-gray-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <h3 className="font-display font-bold text-lg text-[#1C1C1C]">
              No restaurants match your filters
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              Try clearing your search or switching to another cuisine.
            </p>
            <button
              onClick={() => {
                setSearch('');
                setCuisine('All');
                setTopRated(false);
                setFastDelivery(false);
                setVegOnly(false);
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-[#E23744] text-white text-sm font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {restaurants.map((r) => (
              <Link
                key={r.id}
                to={`/restaurant/${r.slug}`}
                className="group bg-white rounded-2xl overflow-hidden border border-gray-200 hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col"
              >
                <div className="relative h-48 overflow-hidden bg-gray-100">
                  <img
                    src={r.coverImage}
                    alt={r.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                  {r.isPromoted && (
                    <span className="absolute top-3 left-3 bg-[#E23744] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow">
                      Crave Pick
                    </span>
                  )}
                  <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur text-[#1C1C1C] text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#E23744]" />
                    {r.prepTimeMin}–{r.prepTimeMin + 10} min
                  </span>
                  <span className="absolute bottom-3 right-3 bg-emerald-600 text-white text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1 shadow-xs tabular-nums">
                    {r.ratingAvg.toFixed(1)}
                    <Star className="w-3 h-3 fill-white" />
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-lg text-[#1C1C1C] group-hover:text-[#E23744] transition-colors leading-snug">
                        {r.name}
                      </h3>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                      {r.cuisines.join(' · ')}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      {r.city}
                    </span>
                    <span className="font-medium tabular-nums shrink-0">
                      {formatPHP(r.priceForTwo)} for two · {formatPHP(r.deliveryFee)} del.
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
