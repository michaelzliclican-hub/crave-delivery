import { useState } from 'react';
import { Star, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Order } from '../types';

interface Props {
  order: Order;
  onClose: () => void;
  onSubmitted: (updated: Order) => void;
}

export function RatingModal({ order, onClose, onSubmitted }: Props) {
  const [restaurantRating, setRestaurantRating] = useState(5);
  const [riderRating, setRiderRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = await apiFetch<{ order: Order }>(`/api/orders/${order.id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          restaurantRating,
          riderRating: order.riderId ? riderRating : undefined,
          comment,
        }),
      });
      onSubmitted(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl z-10 space-y-5"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-display font-bold text-xl text-[#1C1C1C]">Rate Your Delivery</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Order {order.orderCode} · {order.restaurantName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Restaurant stars */}
        <div>
          <label className="block text-sm font-semibold text-[#1C1C1C] mb-2">
            How was the food from {order.restaurantName}?
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => setRestaurantRating(star)}
                className="p-1 cursor-pointer"
              >
                <Star
                  className={`w-8 h-8 transition-colors ${
                    star <= restaurantRating
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-gray-300'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Rider stars */}
        {order.riderName && (
          <div>
            <label className="block text-sm font-semibold text-[#1C1C1C] mb-2">
              How was your delivery with {order.riderName}?
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRiderRating(star)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      star <= riderRating
                        ? 'fill-emerald-500 text-emerald-500'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-[#1C1C1C] mb-1.5">
            Share a quick review (optional)
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Food arrived hot, crispy, and right on time!"
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E23744]"
          />
        </div>

        {error && <p className="text-sm text-red-600 font-medium">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-semibold text-sm disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Submitting...' : 'Submit Rating'}
        </button>
      </form>
    </div>
  );
}
