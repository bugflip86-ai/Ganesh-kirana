"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Search,
  Loader2,
  MapPin,
  FileSpreadsheet,
  Clock,
  Phone,
  Package,
  AlertCircle,
} from "lucide-react";
import { subscribeOrderById, searchOrdersByPhone } from "@/lib/store";
import { Order } from "@/types";
import { formatDateTime, formatINR, getRecentOrderIds } from "@/lib/utils";
import { exportOrderToExcel } from "@/lib/excel";
import { OrderTrackerTimeline } from "@/components/OrderTrackerTimeline";
import { StatusBadge } from "@/components/StatusBadge";
import { DemoBanner } from "@/components/DemoBanner";

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") || "";

  const [queryInput, setQueryInput] = useState(initialId);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [activeOrderId, setActiveOrderId] = useState(initialId);
  const [order, setOrder] = useState<Order | null>(null);
  const [phoneMatches, setPhoneMatches] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(Boolean(initialId));
  const [error, setError] = useState("");

  useEffect(() => {
    const ids = getRecentOrderIds();
    queueMicrotask(() => {
      setRecentIds(ids);
      if (!initialId && ids.length > 0) {
        setActiveOrderId(ids[0]);
        setQueryInput(ids[0]);
        setSearched(true);
      }
    });
  }, [initialId]);

  useEffect(() => {
    if (!activeOrderId) return;
    queueMicrotask(() => {
      setLoading(true);
      setError("");
    });
    const unsub = subscribeOrderById(
      activeOrderId,
      (found) => {
        setOrder(found);
        setLoading(false);
      },
      () => {
        setError("Failed to fetch live order status.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, [activeOrderId]);

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = queryInput.trim();
    if (!raw) return;

    setSearched(true);
    setError("");
    setPhoneMatches([]);

    const digitsOnly = raw.replace(/\D/g, "");
    if (/^\d{10}$/.test(digitsOnly) && !raw.toUpperCase().startsWith("GK-")) {
      setLoading(true);
      setActiveOrderId("");
      setOrder(null);
      try {
        const matches = await searchOrdersByPhone(digitsOnly);
        setPhoneMatches(matches);
        if (matches.length === 1) {
          setActiveOrderId(matches[0].orderNumber);
        }
      } catch {
        setError("Could not search orders by phone number.");
      } finally {
        setLoading(false);
      }
      return;
    }

    setActiveOrderId(raw.toUpperCase());
  }, [queryInput]);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <DemoBanner />

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Store
          </Link>
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <MapPin className="h-4 w-4 text-brand-600" />
            Track Order
          </div>
          <div className="w-16" />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5 space-y-5">
        {/* Search Box */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h1 className="text-base font-extrabold text-slate-900">
            Check live delivery status
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Enter your Order ID (e.g., <span className="font-mono font-semibold">GK-1042</span>) or 10-digit mobile number.
          </p>

          <form onSubmit={handleSearch} className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="GK-1042 or 9876543210"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-medium focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700 active:scale-[0.98]"
            >
              Track
            </button>
          </form>

          {recentIds.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-400">
                Recent:
              </span>
              {recentIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setQueryInput(id);
                    setActiveOrderId(id);
                    setPhoneMatches([]);
                    setSearched(true);
                  }}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                    activeOrderId.toUpperCase() === id.toUpperCase()
                      ? "border-brand-600 bg-brand-50 text-brand-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                  }`}
                >
                  {id}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Phone Search Multiple Results */}
        {phoneMatches.length > 1 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              {phoneMatches.length} orders found for this number
            </p>
            <div className="space-y-2">
              {phoneMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveOrderId(m.orderNumber)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                    activeOrderId === m.orderNumber
                      ? "border-brand-600 bg-brand-50"
                      : "border-slate-200 hover:border-brand-300"
                  }`}
                >
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      {m.orderNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(m.createdAt)} • {formatINR(m.total)}
                    </p>
                  </div>
                  <StatusBadge status={m.status} />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
            <p className="mt-2 text-xs font-medium">Checking live status...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Not Found */}
        {!loading &&
          searched &&
          !order &&
          phoneMatches.length === 0 &&
          !error && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Package className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-800">
                Order not found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Double-check your Order ID (like GK-1042) or 10-digit phone
                number.
              </p>
            </div>
          )}

        {/* Live Order Card */}
        {!loading && order && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-brand-50/70 px-5 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                  Live Status • Updates Automatically
                </p>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Order #{order.orderNumber}
                </h2>
              </div>
              <StatusBadge status={order.status} />
            </div>

            <div className="grid gap-6 p-5 md:grid-cols-2">
              {/* Timeline */}
              <div>
                <h3 className="mb-4 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Delivery Progress
                </h3>
                <OrderTrackerTimeline status={order.status} />
              </div>

              {/* Details */}
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{formatDateTime(order.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {order.customerName} • {order.phone}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{order.address}</span>
                  </div>
                  {order.notes && (
                    <p className="rounded-lg bg-white px-2.5 py-1.5 text-slate-600 border border-slate-200">
                      Note: {order.notes}
                    </p>
                  )}
                </div>

                {/* Items */}
                <div>
                  <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Items ({order.items.reduce((s, i) => s + i.qty, 0)})
                  </h3>
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-3">
                    {order.items.map((item, idx) => (
                      <li
                        key={`${item.productId}-${idx}`}
                        className="flex items-center justify-between py-2 text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate font-semibold text-slate-900">
                            {item.name}
                          </p>
                          <p className="text-slate-500">
                            {item.unit} × {item.qty}
                          </p>
                        </div>
                        <p className="font-bold text-slate-900">
                          {formatINR(item.price * item.qty)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Totals */}
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{formatINR(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Fee</span>
                    <span>
                      {order.deliveryFee === 0
                        ? "FREE"
                        : formatINR(order.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-slate-900">
                    <span>Total (Cash on Delivery)</span>
                    <span>{formatINR(order.total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => exportOrderToExcel(order)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Download Receipt (.xlsx)
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
          <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
