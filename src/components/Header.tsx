"use client";

import React from "react";
import Link from "next/link";
import {
  Search,
  ShoppingBag,
  MapPin,
  Zap,
  ShieldCheck,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
}

export function Header({ searchQuery, onSearchChange }: HeaderProps) {
  const { totalItems, total, openCart } = useCart();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-3 py-2.5 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Zap className="h-5 w-5 fill-highlight-400 text-highlight-400" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                Ganesh Kirana
              </h1>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-highlight-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 sm:text-[11px]">
                  <Zap className="h-3 w-3 fill-amber-500 text-amber-500" />
                  Delivery in 15 mins • COD
                </span>
              </div>
            </div>
          </Link>

          {/* Desktop Search */}
          <div className="hidden flex-1 max-w-md md:block mx-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search milk, atta, biscuits, soap..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/track"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 sm:px-3"
            >
              <MapPin className="h-3.5 w-3.5 text-brand-600" />
              <span>Track Order</span>
            </Link>

            <Link
              href="/admin"
              title="Owner Admin"
              aria-label="Owner Admin"
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Admin</span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="relative inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.98]"
            >
              <ShoppingBag className="h-4 w-4" />
              {totalItems > 0 ? (
                <span className="hidden sm:inline">
                  {totalItems} • {formatINR(total)}
                </span>
              ) : (
                <span className="hidden sm:inline">Cart</span>
              )}
              {totalItems > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-highlight-400 px-1 text-[10px] font-extrabold text-slate-900 sm:hidden">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="mt-2.5 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products or categories..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
