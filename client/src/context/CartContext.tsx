import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { MenuItem, Restaurant, SelectedAddon } from '../types';

export interface CartEntry {
  key: string;
  menuItem: MenuItem;
  quantity: number;
  selectedAddons: SelectedAddon[];
  selectedOptionIds: string[];
  unitTotal: number;
}

interface CartState {
  restaurant: Restaurant | null;
  items: CartEntry[];
  promoCode: string | null;
  promoDiscount: number;
  tipAmount: number;
}

interface CartContextValue extends CartState {
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  grandTotal: number;
  addItem: (
    restaurant: Restaurant,
    menuItem: MenuItem,
    selectedAddons: SelectedAddon[],
    selectedOptionIds: string[],
    quantity?: number
  ) => void;
  updateQuantity: (key: string, delta: number) => void;
  removeItem: (key: string) => void;
  applyPromo: (code: string | null, discount: number) => void;
  setTipAmount: (tip: number) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'crave_cart_v1';

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as CartState;
  } catch {
    // ignore corrupted storage
  }
  return {
    restaurant: null,
    items: [],
    promoCode: null,
    promoDiscount: 0,
    tipAmount: 20,
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>(loadInitialCart);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const addItem = (
    restaurant: Restaurant,
    menuItem: MenuItem,
    selectedAddons: SelectedAddon[],
    selectedOptionIds: string[],
    quantity = 1
  ) => {
    const sortedIds = [...selectedOptionIds].sort();
    const key = `${menuItem.id}__${sortedIds.join('|')}`;
    const addonTotal = selectedAddons.reduce((s, a) => s + a.priceDelta, 0);
    const unitTotal = menuItem.price + addonTotal;

    setState((prev) => {
      const switchingRestaurant =
        prev.restaurant && prev.restaurant.id !== restaurant.id && prev.items.length > 0;

      if (switchingRestaurant) {
        return {
          restaurant,
          items: [{ key, menuItem, quantity, selectedAddons, selectedOptionIds: sortedIds, unitTotal }],
          promoCode: null,
          promoDiscount: 0,
          tipAmount: 20,
        };
      }

      const existing = prev.items.find((it) => it.key === key);
      const nextItems = existing
        ? prev.items.map((it) =>
            it.key === key ? { ...it, quantity: it.quantity + quantity } : it
          )
        : [
            ...prev.items,
            { key, menuItem, quantity, selectedAddons, selectedOptionIds: sortedIds, unitTotal },
          ];

      return {
        ...prev,
        restaurant,
        items: nextItems,
      };
    });
  };

  const updateQuantity = (key: string, delta: number) => {
    setState((prev) => {
      const nextItems = prev.items
        .map((it) => (it.key === key ? { ...it, quantity: it.quantity + delta } : it))
        .filter((it) => it.quantity > 0);

      return {
        ...prev,
        restaurant: nextItems.length === 0 ? null : prev.restaurant,
        items: nextItems,
        promoCode: nextItems.length === 0 ? null : prev.promoCode,
        promoDiscount: nextItems.length === 0 ? 0 : prev.promoDiscount,
      };
    });
  };

  const removeItem = (key: string) => {
    updateQuantity(key, -999);
  };

  const applyPromo = (code: string | null, discount: number) => {
    setState((prev) => ({ ...prev, promoCode: code, promoDiscount: discount }));
  };

  const setTipAmount = (tipAmount: number) => {
    setState((prev) => ({ ...prev, tipAmount: Math.max(0, tipAmount) }));
  };

  const clearCart = () => {
    setState({
      restaurant: null,
      items: [],
      promoCode: null,
      promoDiscount: 0,
      tipAmount: 20,
    });
  };

  const derived = useMemo(() => {
    const itemCount = state.items.reduce((s, it) => s + it.quantity, 0);
    const subtotal = state.items.reduce((s, it) => s + it.unitTotal * it.quantity, 0);
    const deliveryFee = state.restaurant && itemCount > 0 ? state.restaurant.deliveryFee : 0;
    const effectiveDiscount = Math.min(state.promoDiscount, subtotal);
    const grandTotal =
      itemCount > 0 ? Math.max(0, subtotal - effectiveDiscount) + deliveryFee + state.tipAmount : 0;
    return { itemCount, subtotal, deliveryFee, grandTotal };
  }, [state]);

  return (
    <CartContext.Provider
      value={{
        ...state,
        ...derived,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        applyPromo,
        setTipAmount,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
