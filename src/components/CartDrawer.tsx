"use client";

import React from "react";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  FileSpreadsheet,
  ArrowRight,
  Truck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { FREE_DELIVERY_THRESHOLD } from "@/types";
import { formatINR } from "@/lib/utils";
import { exportCartToExcel } from "@/lib/excel";
import { ProductImage } from "./ProductImage";

interface CartDrawerProps {
  onProceedToCheckout: () => void;
}

export function CartDrawer({ onProceedToCheckout }: CartDrawerProps) {
  const {
    items,
    totalItems,
    subtotal,
    deliveryFee,
    total,
    isCartOpen,
    closeCart,
    updateQty,
    removeItem,
    clearCart,
  } = useCart();

  if (!isCartOpen) return null;

  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeDeliveryProgress = Math.min(
    100,
    (subtotal / FREE_DELIVERY_THRESHOLD) * 100
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close cart"
        onClick={closeCart}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
      />

      {/* Panel */}
      <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-brand-600" />
            <h2 className="text-base font-extrabold text-slate-900">
              Your Basket
            </h2>
            {totalItems > 0 && (
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-700">
                {totalItems} {totalItems === 1 ? "item" : "items"}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-slate-500 hover:text-red-600"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={closeCart}
              aria-label="Close cart drawer"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Free delivery meter */}
        {items.length > 0 && (
          <div className="border-b border-emerald-100 bg-brand-50 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-800">
              <Truck className="h-4 w-4 shrink-0 text-brand-600" />
              {remainingForFree === 0 ? (
                <span>Yay! You unlocked FREE 15-min delivery.</span>
              ) : (
                <span>
                  Add <strong>{formatINR(remainingForFree)}</strong> more for{" "}
                  <strong>FREE delivery</strong>
                </span>
              )}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-300"
                style={{ width: `${freeDeliveryProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="mt-4 text-base font-bold text-slate-900">
                Your basket is empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Add everyday essentials from Ganesh Kirana and get them
                delivered in 15 minutes.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((item) => {
                const atMax = item.qty >= item.maxStock;
                return (
                  <li key={item.productId} className="flex gap-3 py-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                      <ProductImage
                        src={item.imageUrl}
                        alt={item.name}
                        category={item.category}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.unit} • {formatINR(item.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          aria-label={`Remove ${item.name}`}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-brand-200 bg-brand-50 text-brand-700">
                          <button
                            type="button"
                            onClick={() =>
                              updateQty(item.productId, item.qty - 1)
                            }
                            aria-label="Decrease quantity"
                            className="flex h-7 w-7 items-center justify-center rounded-l-lg hover:bg-brand-100"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-extrabold">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            disabled={atMax}
                            onClick={() =>
                              updateQty(item.productId, item.qty + 1)
                            }
                            aria-label="Increase quantity"
                            className={`flex h-7 w-7 items-center justify-center rounded-r-lg ${
                              atMax
                                ? "cursor-not-allowed opacity-40"
                                : "hover:bg-brand-100"
                            }`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-sm font-bold text-slate-900">
                          {formatINR(item.price * item.qty)}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-3">
            {/* Bill summary */}
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Delivery Fee</span>
                {deliveryFee === 0 ? (
                  <span className="font-bold text-brand-600">FREE</span>
                ) : (
                  <span className="font-semibold text-slate-900">
                    {formatINR(deliveryFee)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>Grand Total (COD)</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>

            {/* Excel Export */}
            <button
              type="button"
              onClick={() =>
                exportCartToExcel(items, subtotal, deliveryFee, total)
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Cart to Excel (.xlsx)
            </button>

            {/* Checkout CTA */}
            <button
              type="button"
              onClick={() => {
                closeCart();
                onProceedToCheckout();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.99]"
            >
              Proceed to Checkout • {formatINR(total)}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
