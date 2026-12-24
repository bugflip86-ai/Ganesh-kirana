"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FileSpreadsheet,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Download,
  Phone,
  MapPin,
} from "lucide-react";
import { getOrderById } from "@/lib/store";
import { exportOrderToExcel } from "@/lib/excel";
import { Order } from "@/types";
import { formatDateTime, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";

export default function ExportOrderPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = decodeURIComponent(params?.orderId ?? "");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const autoTriggered = useRef(false);

  useEffect(() => {
    if (!orderId) return;
    let active = true;

    async function load() {
      try {
        const result = await getOrderById(orderId);
        if (!active) return;
        if (!result) {
          setError(`Order "${orderId}" was not found.`);
        } else {
          setOrder(result);
          if (!autoTriggered.current) {
            autoTriggered.current = true;
            exportOrderToExcel(result);
            setDownloaded(true);
          }
        }
      } catch {
        if (active) setError("Could not load order details.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8">
      <div className="mx-auto max-w-lg">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Ganesh Kirana
          </Link>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
            <FileSpreadsheet className="h-4 w-4" />
            Excel Export
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-600" />
            <p className="mt-3 text-sm font-bold text-slate-800">
              Preparing Excel sheet for {orderId}...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Download will start automatically.
            </p>
          </div>
        ) : error || !order ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
            <h1 className="mt-3 text-base font-extrabold text-slate-900">
              Unable to Export Order
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {error || "Order does not exist."}
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
            >
              Back to Store
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Banner */}
            <div className="border-b border-emerald-100 bg-brand-50 p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="mt-2.5 text-lg font-extrabold text-slate-900">
                Ganesh_Kirana_Order_{order.orderNumber}.xlsx
              </h1>
              <p className="mt-1 text-xs font-medium text-brand-800">
                {downloaded
                  ? "Your Excel spreadsheet download started automatically!"
                  : "Ready to download your Excel receipt."}
              </p>

              <button
                type="button"
                onClick={() => {
                  exportOrderToExcel(order);
                  setDownloaded(true);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-brand-700"
              >
                <Download className="h-4 w-4" />
                Download Excel Again
              </button>
            </div>

            {/* Receipt Summary */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Order Summary
                  </p>
                  <p className="text-base font-extrabold text-slate-900">
                    #{order.orderNumber}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1.5 text-slate-700">
                <p className="font-bold text-slate-900">{order.customerName}</p>
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {order.phone}
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {order.address}
                </p>
                <p className="pt-1 text-[11px] text-slate-400">
                  {formatDateTime(order.createdAt)} • COD
                </p>
              </div>

              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400">
                    <th className="py-2 font-semibold">Item</th>
                    <th className="py-2 text-center font-semibold">Qty</th>
                    <th className="py-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.productId}-${idx}`}>
                      <td className="py-2 pr-2">
                        <p className="font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {item.unit} • {formatINR(item.price)}
                        </p>
                      </td>
                      <td className="py-2 text-center font-bold text-slate-700">
                        {item.qty}
                      </td>
                      <td className="py-2 text-right font-bold text-slate-900">
                        {formatINR(item.price * item.qty)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-slate-200 pt-3 space-y-1 text-xs">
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
                <div className="flex justify-between pt-1 text-sm font-extrabold text-slate-900">
                  <span>Total (Cash on Delivery)</span>
                  <span>{formatINR(order.total)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
