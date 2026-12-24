"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import { CartItem, Product } from "@/types";
import { calculateDeliveryFee } from "@/lib/utils";

const CART_STORAGE_KEY = "ganesh_kirana_cart_v1";

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product) => void;
  updateQty: (productId: string, nextQty: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getItemQty: (productId: string) => number;
  syncWithProducts: (products: Product[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setItems(parsed);
        }
      } catch {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, hydrated]);

  const addToCart = useCallback((product: Product) => {
    if (!product.isAvailable || product.stock <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(existing.qty + 1, product.stock);
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, qty: nextQty, maxStock: product.stock, price: product.price }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          category: product.category,
          unit: product.unit,
          price: product.price,
          qty: 1,
          imageUrl: product.imageUrl,
          maxStock: product.stock,
        },
      ];
    });
  }, []);

  const updateQty = useCallback((productId: string, nextQty: number) => {
    setItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((i) => i.productId !== productId);
      }
      return prev.map((i) =>
        i.productId === productId
          ? { ...i, qty: Math.min(nextQty, i.maxStock) }
          : i
      );
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const getItemQty = useCallback(
    (productId: string) =>
      items.find((i) => i.productId === productId)?.qty ?? 0,
    [items]
  );

  const syncWithProducts = useCallback((products: Product[]) => {
    if (products.length === 0) return;
    const productMap = new Map(products.map((p) => [p.id, p]));
    setItems((prev) => {
      let changed = false;
      const next: CartItem[] = [];
      for (const item of prev) {
        const latest = productMap.get(item.productId);
        if (!latest || !latest.isAvailable || latest.stock <= 0) {
          changed = true;
          continue;
        }
        const qty = Math.min(item.qty, latest.stock);
        if (
          qty !== item.qty ||
          latest.price !== item.price ||
          latest.stock !== item.maxStock ||
          latest.name !== item.name ||
          latest.unit !== item.unit
        ) {
          changed = true;
        }
        next.push({
          ...item,
          name: latest.name,
          unit: latest.unit,
          price: latest.price,
          imageUrl: latest.imageUrl,
          maxStock: latest.stock,
          qty,
        });
      }
      return changed ? next : prev;
    });
  }, []);

  const totals = useMemo(() => {
    const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const deliveryFee = calculateDeliveryFee(subtotal);
    const total = subtotal + deliveryFee;
    return { totalItems, subtotal, deliveryFee, total };
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      ...totals,
      isCartOpen,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      addToCart,
      updateQty,
      removeItem,
      clearCart,
      getItemQty,
      syncWithProducts,
    }),
    [
      items,
      totals,
      isCartOpen,
      addToCart,
      updateQty,
      removeItem,
      clearCart,
      getItemQty,
      syncWithProducts,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
