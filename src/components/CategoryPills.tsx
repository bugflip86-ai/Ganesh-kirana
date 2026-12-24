"use client";

import React from "react";
import { PRODUCT_CATEGORIES, ProductCategory } from "@/types";

interface CategoryPillsProps {
  selected: "All" | ProductCategory;
  onSelect: (category: "All" | ProductCategory) => void;
}

export function CategoryPills({ selected, onSelect }: CategoryPillsProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
      {PRODUCT_CATEGORIES.map((category) => {
        const isActive = selected === category;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(category)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all sm:text-[13px] ${
              isActive
                ? "border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-600/20"
                : "border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            }`}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}
