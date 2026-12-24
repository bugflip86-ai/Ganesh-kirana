"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  ArrowRight,
  Zap,
  ShieldCheck,
  SearchX,
  Loader2,
  Truck,
} from "lucide-react";
import { subscribeProducts } from "@/lib/store";
import { Product, ProductCategory, FREE_DELIVERY_THRESHOLD } from "@/types";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";
import { DemoBanner } from "@/components/DemoBanner";
import { Header } from "@/components/Header";
import { CategoryPills } from "@/components/CategoryPills";
import { ProductCard } from "@/components/ProductCard";
import { CartDrawer } from "@/components/CartDrawer";
import { CheckoutModal } from "@/components/CheckoutModal";

export default function StorefrontPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | ProductCategory
  >("All");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const { totalItems, total, openCart, syncWithProducts } = useCart();

  useEffect(() => {
    const unsubscribe = subscribeProducts(
      (list) => {
        setProducts(list);
        syncWithProducts(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [syncWithProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === "All" || p.category === selectedCategory;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <DemoBanner />
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-24 pt-3 sm:px-6 sm:pb-12">
        {/* Compact Promise Strip */}
        <section className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-emerald-500 px-4 py-3.5 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Zap className="h-5 w-5 fill-highlight-400 text-highlight-400" />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-tight sm:text-base">
                Fresh Groceries in 10–15 Minutes
              </p>
              <p className="text-xs text-emerald-50">
                Free delivery above {formatINR(FREE_DELIVERY_THRESHOLD)} • Pay
                Cash on Delivery
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold sm:inline-flex">
            <Truck className="h-3.5 w-3.5 text-highlight-300" />
            Local Neighborhood Store
          </div>
        </section>

        {/* Categories */}
        <section className="sticky top-[106px] z-20 -mx-3 mb-4 border-b border-slate-200/70 bg-[#F8FAFC]/95 px-3 py-2 backdrop-blur-sm md:top-[61px] sm:-mx-6 sm:px-6">
          <CategoryPills
            selected={selectedCategory}
            onSelect={setSelectedCategory}
          />
        </section>

        {/* Section heading */}
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
            {selectedCategory === "All" ? "All Essentials" : selectedCategory}
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "item" : "items"}
          </span>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
            <p className="mt-2 text-sm font-medium">Loading fresh stock...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center px-4">
            <SearchX className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-800">
              No products found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different search term or switch categories.
            </p>
            {(searchQuery || selectedCategory !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                }}
                className="mt-4 rounded-xl bg-brand-50 px-4 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100"
              >
                Show All Products
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 px-4 text-center text-xs text-slate-500">
        <p className="font-semibold text-slate-700">
          Ganesh Kirana • Everyday Neighborhood General Store
        </p>
        <p className="mt-1">
          Fast 15-min doorstep delivery • Cash on Delivery only
        </p>
        <div className="mt-3 flex items-center justify-center gap-4">
          <Link href="/track" className="font-semibold text-brand-600 hover:underline">
            Track Order
          </Link>
          <span className="text-slate-300">•</span>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 hover:underline"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Owner Admin
          </Link>
        </div>
      </footer>

      {/* Mobile Floating Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-3 left-3 right-3 z-30 sm:hidden">
          <button
            type="button"
            onClick={openCart}
            className="flex w-full items-center justify-between rounded-2xl bg-brand-600 px-4 py-3 text-white shadow-lg shadow-brand-600/30 active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div className="text-left">
                <p className="text-[11px] font-medium text-emerald-100">
                  {totalItems} {totalItems === 1 ? "item" : "items"}
                </p>
                <p className="text-sm font-extrabold leading-none">
                  {formatINR(total)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold">
              View Cart
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* Drawers / Modals */}
      <CartDrawer onProceedToCheckout={() => setIsCheckoutOpen(true)} />
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
      />
    </div>
  );
}
