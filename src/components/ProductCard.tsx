"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";
import { Product } from "@/types";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, updateQty, getItemQty } = useCart();
  const qty = getItemQty(product.id);
  const outOfStock = !product.isAvailable || product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= 5;
  const atMax = qty >= product.stock;

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white transition-all ${
        outOfStock
          ? "border-slate-200 opacity-65 grayscale-[0.5]"
          : "border-slate-200/90 hover:border-brand-300 hover:shadow-md hover:shadow-slate-200/60"
      }`}
    >
      {/* Image area */}
      <div className="relative aspect-square w-full overflow-hidden border-b border-slate-100 bg-slate-50">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          category={product.category}
        />

        {/* Stock badge */}
        <div className="absolute left-2 top-2">
          {outOfStock ? (
            <span className="inline-flex items-center rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              Out of Stock
            </span>
          ) : lowStock ? (
            <span className="inline-flex items-center rounded-md bg-highlight-400 px-2 py-0.5 text-[10px] font-bold text-slate-900 shadow-sm">
              Only {product.stock} left
            </span>
          ) : (
            <span className="inline-flex items-center rounded-md bg-emerald-50/95 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700 ring-1 ring-emerald-200/80">
              In Stock
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
          {product.category}
        </p>
        <h3 className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900 sm:text-sm">
          {product.name}
        </h3>
        <p className="mt-1 text-xs font-medium text-slate-500">{product.unit}</p>

        {/* Price + Action */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div>
            <p className="text-sm font-extrabold text-slate-900 sm:text-[15px]">
              {formatINR(product.price)}
            </p>
          </div>

          {outOfStock ? (
            <button
              type="button"
              disabled
              className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-400"
            >
              Sold Out
            </button>
          ) : qty === 0 ? (
            <button
              type="button"
              onClick={() => addToCart(product)}
              className="inline-flex items-center gap-0.5 rounded-lg border border-brand-600 bg-brand-50 px-3 py-1.5 text-xs font-extrabold text-brand-700 transition hover:bg-brand-600 hover:text-white active:scale-95"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              ADD
            </button>
          ) : (
            <div className="inline-flex items-center rounded-lg bg-brand-600 text-white shadow-sm">
              <button
                type="button"
                onClick={() => updateQty(product.id, qty - 1)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-l-lg hover:bg-brand-700 active:scale-90"
              >
                <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
              </button>
              <span className="min-w-5 text-center text-xs font-extrabold">
                {qty}
              </span>
              <button
                type="button"
                disabled={atMax}
                onClick={() => updateQty(product.id, qty + 1)}
                aria-label={`Increase quantity of ${product.name}`}
                className={`flex h-7 w-7 items-center justify-center rounded-r-lg transition ${
                  atMax
                    ? "cursor-not-allowed opacity-45"
                    : "hover:bg-brand-700 active:scale-90"
                }`}
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
