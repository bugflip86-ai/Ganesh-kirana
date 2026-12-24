import React from "react";
import {
  CheckCircle2,
  ClipboardList,
  Package,
  Bike,
  XCircle,
} from "lucide-react";
import { ORDER_STATUS_STEPS, OrderStatus } from "@/types";

const STEP_ICONS = {
  Pending: ClipboardList,
  Packed: Package,
  "Out for Delivery": Bike,
  Delivered: CheckCircle2,
};

export function OrderTrackerTimeline({ status }: { status: OrderStatus }) {
  if (status === "Cancelled") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
        <XCircle className="h-6 w-6 shrink-0" />
        <div>
          <p className="font-semibold">Order Cancelled</p>
          <p className="text-xs text-red-600">
            This order was cancelled. Please contact Ganesh Kirana for help.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = ORDER_STATUS_STEPS.findIndex((s) => s.status === status);

  return (
    <div className="space-y-4">
      {ORDER_STATUS_STEPS.map((step, index) => {
        const Icon = STEP_ICONS[step.status];
        const isCompleted = index < currentIndex;
        const isActive = index === currentIndex;
        const isReached = isCompleted || isActive;

        return (
          <div key={step.status} className="relative flex items-start gap-3.5">
            {/* Connector line */}
            {index < ORDER_STATUS_STEPS.length - 1 && (
              <div
                className={`absolute left-[17px] top-9 h-7 w-0.5 ${
                  index < currentIndex ? "bg-brand-600" : "bg-slate-200"
                }`}
              />
            )}

            <div
              className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                isActive
                  ? "border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-600/30"
                  : isCompleted
                    ? "border-brand-600 bg-brand-50 text-brand-600"
                    : "border-slate-200 bg-white text-slate-400"
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>

            <div className="pt-0.5">
              <div className="flex items-center gap-2">
                <p
                  className={`text-sm font-semibold ${
                    isReached ? "text-slate-900" : "text-slate-400"
                  }`}
                >
                  {step.label}
                </p>
                {isActive && (
                  <span className="inline-flex items-center rounded-full bg-highlight-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                    Current
                  </span>
                )}
              </div>
              <p
                className={`text-xs ${
                  isReached ? "text-slate-500" : "text-slate-400"
                }`}
              >
                {step.subtitle}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
