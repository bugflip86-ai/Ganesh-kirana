"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  CheckCircle2,
  Loader2,
  MessageCircle,
  FileSpreadsheet,
  MapPin,
  Banknote,
  AlertCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { placeOrder } from "@/lib/store";
import {
  buildWhatsAppOrderUrl,
  formatINR,
  saveRecentOrderId,
} from "@/lib/utils";
import { exportOrderToExcel } from "@/lib/excel";
import { Order } from "@/types";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CheckoutModal({ isOpen, onClose }: CheckoutModalProps) {
  const { items, subtotal, deliveryFee, total, clearCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [whatsAppUrl, setWhatsAppUrl] = useState("");

  if (!isOpen) return null;

  const handleClose = () => {
    setError("");
    setPlacedOrder(null);
    setWhatsAppUrl("");
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanedPhone = phone.replace(/\D/g, "");
    if (customerName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^\d{10}$/.test(cleanedPhone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (address.trim().length < 6) {
      setError("Please enter your full delivery address / landmark.");
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrder(items, {
        customerName,
        phone: cleanedPhone,
        address,
        notes,
      });

      saveRecentOrderId(order.orderNumber);
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const waUrl = buildWhatsAppOrderUrl(order, origin);

      // Instant silent notification to owner's Telegram (non-blocking)
      fetch("/api/notify-telegram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order, origin }),
      }).catch(() => {
        // Do not block checkout if Telegram notification fails
      });

      setPlacedOrder(order);
      setWhatsAppUrl(waUrl);
      clearCart();
      setCustomerName("");
      setPhone("");
      setAddress("");
      setNotes("");

      // Attempt to open WhatsApp automatically
      try {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      } catch {
        // user can click the manual WhatsApp button
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not place order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
    >
      <button
        type="button"
        onClick={handleClose}
        aria-label="Close checkout"
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
            {placedOrder ? "Order Confirmed!" : "Delivery Details (COD)"}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {placedOrder ? (
          <div className="p-6 text-center space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-brand-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
                Cash on Delivery • 15 Mins
              </p>
              <h3 className="mt-1 text-xl font-extrabold text-slate-900">
                Order #{placedOrder.orderNumber}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Total to pay at doorstep:{" "}
                <strong className="text-slate-900">
                  {formatINR(placedOrder.total)}
                </strong>
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-brand-50 p-3.5 text-left text-xs text-brand-900">
              <p className="font-semibold">
                WhatsApp confirmation has been prepared for Ganesh Kirana.
              </p>
              <p className="mt-1 text-brand-700">
                If WhatsApp didn&apos;t open automatically, tap the green button
                below to send your order details + 1-click Excel link to the
                shop owner.
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-sm font-extrabold text-white shadow-sm transition hover:brightness-95"
              >
                <MessageCircle className="h-4 w-4" />
                Send Order on WhatsApp
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href={`/track?id=${placedOrder.orderNumber}`}
                  onClick={handleClose}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Track Order
                </Link>
                <button
                  type="button"
                  onClick={() => exportOrderToExcel(placedOrder)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  Download Excel
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Rahul Sharma"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Mobile Number (10 digits) *
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="e.g., 9876543210"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Full Delivery Address / Landmark *
              </label>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House/Flat No., Building, Street, Near Landmark..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Order Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Call on arrival, ring bell twice"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            {/* Payment badge */}
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-brand-50 p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Banknote className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-brand-900">
                  Cash on Delivery (COD)
                </p>
                <p className="text-[11px] text-brand-700">
                  Pay {formatINR(total)} when your groceries arrive.
                </p>
              </div>
            </div>

            {/* Summary */}
            <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({items.reduce((s, i) => s + i.qty, 0)} items)</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span className="font-semibold text-brand-600">
                  {deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-slate-900">
                <span>Total Payable</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || items.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Placing Order...
                </>
              ) : (
                `Place Order (Cash on Delivery) • ${formatINR(total)}`
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
