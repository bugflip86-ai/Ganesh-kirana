"use client";

import React, { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { Product, ProductCategory } from "@/types";

const CATEGORIES: ProductCategory[] = [
  "Dairy & Bread",
  "Snacks & Drinks",
  "Staples & Atta",
  "Personal Care",
  "Household",
];

interface ProductFormModalProps {
  isOpen: boolean;
  initialProduct?: Product | null;
  onClose: () => void;
  onSave: (data: Omit<Product, "id" | "createdAt">) => Promise<void>;
}

export function ProductFormModal({
  isOpen,
  initialProduct,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [category, setCategory] = useState<ProductCategory>(
    initialProduct?.category ?? "Dairy & Bread"
  );
  const [unit, setUnit] = useState(initialProduct?.unit ?? "");
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [stock, setStock] = useState(
    initialProduct ? String(initialProduct.stock) : "10"
  );
  const [imageUrl, setImageUrl] = useState(initialProduct?.imageUrl || "");
  const [isAvailable, setIsAvailable] = useState(
    initialProduct?.isAvailable ?? true
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const parsedPrice = Number(price);
    const parsedStock = Math.max(0, Math.floor(Number(stock)));

    if (!name.trim()) {
      setError("Product name is required.");
      return;
    }
    if (!unit.trim()) {
      setError("Unit/weight is required (e.g., 1 kg, 500 ml).");
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError("Enter a valid price greater than 0.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        category,
        unit: unit.trim(),
        price: parsedPrice,
        stock: parsedStock,
        imageUrl: imageUrl.trim(),
        isAvailable,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close modal"
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
      />
      <div className="relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <h2 className="text-base font-extrabold text-slate-900">
            {initialProduct ? "Edit Product" : "Add New Product"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Amul Taaza Milk"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Unit / Weight *
              </label>
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g., 500 ml, 1 kg"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Price (₹) *
              </label>
              <input
                type="number"
                required
                min="1"
                step="0.5"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g., 54"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Stock Quantity *
              </label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Image URL (Optional)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Leave blank to show a clean category icon placeholder.
            </p>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-bold text-slate-800">
                Available for Sale
              </p>
              <p className="text-[11px] text-slate-500">
                Turn off to mark Out of Stock instantly
              </p>
            </div>
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="h-4 w-4 accent-brand-600"
            />
          </label>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {initialProduct ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
