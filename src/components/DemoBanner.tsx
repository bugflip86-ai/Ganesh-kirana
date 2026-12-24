"use client";

import React from "react";
import { Info } from "lucide-react";
import { isFirebaseConfigured } from "@/lib/firebase";

export function DemoBanner() {
  if (isFirebaseConfigured) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">
      <span className="inline-flex items-center gap-1.5 font-medium">
        <Info className="h-3.5 w-3.5 shrink-0 text-amber-600" />
        Running in local Demo Mode. Add Firebase keys to{" "}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
          .env.local
        </code>{" "}
        to enable live cloud sync.
      </span>
    </div>
  );
}
