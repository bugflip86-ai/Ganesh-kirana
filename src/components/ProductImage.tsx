"use client";

import React, { useState } from "react";
import {
  Milk,
  Cookie,
  Wheat,
  Sparkles,
  Home,
  ShoppingBasket,
} from "lucide-react";
import { ProductCategory } from "@/types";

interface ProductImageProps {
  src?: string;
  alt: string;
  category: ProductCategory;
  className?: string;
}

const CATEGORY_STYLE: Record<
  ProductCategory,
  { bg: string; iconColor: string; Icon: React.ElementType }
> = {
  "Dairy & Bread": {
    bg: "bg-sky-50",
    iconColor: "text-sky-600",
    Icon: Milk,
  },
  "Snacks & Drinks": {
    bg: "bg-amber-50",
    iconColor: "text-amber-600",
    Icon: Cookie,
  },
  "Staples & Atta": {
    bg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    Icon: Wheat,
  },
  "Personal Care": {
    bg: "bg-rose-50",
    iconColor: "text-rose-500",
    Icon: Sparkles,
  },
  Household: {
    bg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    Icon: Home,
  },
};

export function ProductImage({
  src,
  alt,
  category,
  className = "h-full w-full",
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const style = CATEGORY_STYLE[category] ?? {
    bg: "bg-slate-100",
    iconColor: "text-slate-500",
    Icon: ShoppingBasket,
  };
  const { Icon } = style;

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center ${style.bg} ${className}`}
        aria-label={alt}
      >
        <Icon className={`h-9 w-9 ${style.iconColor} opacity-80`} strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-contain p-2 ${className}`}
    />
  );
}
