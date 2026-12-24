"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import {
  ArrowLeft,
  Bell,
  Download,
  FileSpreadsheet,
  Images,
  Loader2,
  LogOut,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import {
  addProduct,
  bulkAddProducts,
  deleteProduct,
  seedSampleProducts,
  subscribeOrders,
  subscribeProducts,
  updateOrderStatus,
  updateProduct,
} from "@/lib/store";
import {
  downloadProductImportTemplate,
  exportOrdersToExcel,
  exportOrderToExcel,
  parseProductsFromExcel,
} from "@/lib/excel";
import { compressImageToDataUrl, normalizeMatchKey } from "@/lib/image";
import { formatDateTime, formatINR, isSameDay } from "@/lib/utils";
import { Order, OrderStatus, Product } from "@/types";
import { ProductImage } from "@/components/ProductImage";
import { StatusBadge } from "@/components/StatusBadge";
import { DemoBanner } from "@/components/DemoBanner";
import { ProductFormModal } from "@/components/admin/ProductFormModal";

const ALL_STATUSES: OrderStatus[] = [
  "Pending",
  "Packed",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

function playBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ignore autoplay restriction errors
  }
}

export default function AdminDashboardPage() {
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [demoAdminAuthed, setDemoAdminAuthed] = useState(false);
  const [authLoading, setAuthLoading] = useState(
    isFirebaseConfigured && Boolean(auth)
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<"orders" | "inventory">("orders");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchInv, setSearchInv] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [importingExcel, setImportingExcel] = useState(false);
  const [matchingPhotos, setMatchingPhotos] = useState(false);
  const [bulkMessage, setBulkMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const excelInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);
  const prevPendingCount = useRef<number | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const isAuthenticated = isFirebaseConfigured ? Boolean(user) : demoAdminAuthed;

  useEffect(() => {
    if (!isAuthenticated) return;
    const unsubProducts = subscribeProducts(setProducts);
    const unsubOrders = subscribeOrders((nextOrders) => {
      const pendingCount = nextOrders.filter((o) => o.status === "Pending").length;
      if (
        prevPendingCount.current !== null &&
        pendingCount > prevPendingCount.current &&
        soundEnabled
      ) {
        playBeep();
      }
      prevPendingCount.current = pendingCount;
      setOrders(nextOrders);
    });

    return () => {
      unsubProducts();
      unsubOrders();
    };
  }, [isAuthenticated, soundEnabled]);

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === "Pending").length,
    [orders]
  );
  const todayOrders = useMemo(
    () => orders.filter((o) => isSameDay(o.createdAt)),
    [orders]
  );
  const todayRevenue = useMemo(
    () =>
      todayOrders
        .filter((o) => o.status !== "Cancelled")
        .reduce((sum, o) => sum + o.total, 0),
    [todayOrders]
  );
  const lowStockCount = useMemo(
    () => products.filter((p) => !p.isAvailable || p.stock <= 5).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchInv.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q)
    );
  }, [products, searchInv]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!isFirebaseConfigured || !auth) {
      setDemoAdminAuthed(true);
      return;
    }

    setLoggingIn(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message.replace("Firebase: ", "")
          : "Invalid email or password."
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    } else {
      setDemoAdminAuthed(false);
    }
  };

  const handleSaveProduct = async (data: Omit<Product, "id" | "createdAt">) => {
    if (editingProduct) {
      await updateProduct(editingProduct.id, data);
    } else {
      await addProduct(data);
    }
  };

  const handleToggleStock = async (product: Product) => {
    const nextAvailable = !product.isAvailable;
    await updateProduct(product.id, {
      isAvailable: nextAvailable,
      ...(nextAvailable && product.stock === 0 ? { stock: 10 } : {}),
    });
  };

  const handleDeleteProduct = async (product: Product) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete "${product.name}" from inventory?`)
    ) {
      return;
    }
    await deleteProduct(product.id);
  };

  const handleSeedProducts = async () => {
    setSeeding(true);
    try {
      await seedSampleProducts();
    } finally {
      setSeeding(false);
    }
  };

  const handleBulkExcelImport = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBulkMessage(null);
    setImportingExcel(true);
    try {
      const { products: parsed, skipped } = await parseProductsFromExcel(file);
      if (parsed.length === 0) {
        setBulkMessage({
          type: "error",
          text: "No valid products found. Download the Excel template and ensure each row has a Name and Price.",
        });
        return;
      }
      const added = await bulkAddProducts(parsed);
      setBulkMessage({
        type: "success",
        text: `Imported ${added} product${added === 1 ? "" : "s"} successfully${skipped > 0 ? ` (${skipped} row${skipped === 1 ? "" : "s"} skipped)` : ""}.`,
      });
    } catch (err) {
      setBulkMessage({
        type: "error",
        text:
          err instanceof Error
            ? `Import failed: ${err.message}`
            : "Could not read the Excel file.",
      });
    } finally {
      setImportingExcel(false);
    }
  };

  const handleBulkPhotoMatch = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    if (products.length === 0) {
      setBulkMessage({
        type: "error",
        text: "Import or add products first, then match photos by filename.",
      });
      return;
    }

    setBulkMessage(null);
    setMatchingPhotos(true);
    try {
      const productByKey = new Map<string, Product>();
      for (const p of products) {
        const key = normalizeMatchKey(p.name);
        if (key) productByKey.set(key, p);
      }

      let matched = 0;
      const unmatched: string[] = [];

      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        const fileKey = normalizeMatchKey(file.name);
        let target = productByKey.get(fileKey);

        // Soft fallback: check if filename contains or is contained in product name
        if (!target && fileKey.length >= 3) {
          target = products.find((p) => {
            const pKey = normalizeMatchKey(p.name);
            return pKey.includes(fileKey) || fileKey.includes(pKey);
          });
        }

        if (!target) {
          unmatched.push(file.name);
          continue;
        }

        const dataUrl = await compressImageToDataUrl(file);
        await updateProduct(target.id, { imageUrl: dataUrl });
        matched++;
      }

      const unmatchedText =
        unmatched.length > 0
          ? ` Unmatched: ${unmatched.slice(0, 5).join(", ")}${unmatched.length > 5 ? ` +${unmatched.length - 5} more` : ""}.`
          : "";

      setBulkMessage({
        type: matched > 0 ? "success" : "error",
        text: `Matched ${matched} of ${files.length} photo${files.length === 1 ? "" : "s"} automatically.${unmatchedText}`,
      });
    } catch (err) {
      setBulkMessage({
        type: "error",
        text:
          err instanceof Error
            ? `Photo matching failed: ${err.message}`
            : "Could not process selected photos.",
      });
    } finally {
      setMatchingPhotos(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <DemoBanner />
        <div className="mx-auto flex min-h-[calc(100vh-36px)] max-w-md flex-col justify-center px-4 py-10">
          <div className="mb-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-3 text-xl font-extrabold text-slate-900">
              Ganesh Kirana Admin
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Sign in to manage stock, prices, and incoming orders.
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            {!isFirebaseConfigured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Demo Mode:</strong> Firebase keys are not set yet. Click{" "}
                <em>Enter Demo Dashboard</em> below to test the full admin panel
                locally.
              </div>
            )}

            {loginError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {loginError}
              </div>
            )}

            {isFirebaseConfigured && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@ganeshkirana.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-extrabold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              {isFirebaseConfigured ? "Sign In" : "Enter Demo Dashboard"}
            </button>

            <div className="pt-1 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Customer Storefront
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-12">
      <DemoBanner />

      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              title="Back to storefront"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                Ganesh Kirana — Owner Dashboard
              </h1>
              <p className="truncate text-[11px] text-slate-500">
                {isFirebaseConfigured ? user?.email : "Demo Mode (Local Storage)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? "Mute new order sound" : "Enable new order sound"}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                soundEnabled
                  ? "border-brand-200 bg-brand-50 text-brand-700"
                  : "border-slate-200 bg-white text-slate-400"
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3 pt-4 sm:px-6 space-y-5">
        {/* Metrics */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Pending Orders
            </p>
            <div className="mt-1 flex items-center gap-2">
              <p className="text-2xl font-extrabold text-slate-900">
                {pendingCount}
              </p>
              {pendingCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  <Bell className="h-3 w-3" />
                  New
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Today&apos;s Orders
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {todayOrders.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Today&apos;s Sales
            </p>
            <p className="mt-1 text-2xl font-extrabold text-brand-600">
              {formatINR(todayRevenue)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Low / Out of Stock
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {lowStockCount}
            </p>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                tab === "orders"
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Orders ({orders.length})
              {pendingCount > 0 && (
                <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-highlight-400 px-1 text-[10px] font-extrabold text-slate-900">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab("inventory")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                tab === "inventory"
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Inventory ({products.length})
            </button>
          </div>

          {tab === "orders" ? (
            <button
              type="button"
              disabled={todayOrders.length === 0}
              onClick={() =>
                exportOrdersToExcel(
                  todayOrders,
                  `Today_${new Date().toISOString().slice(0, 10)}`
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export All Today&apos;s Orders (.xlsx)
            </button>
          ) : (
            <div className="flex items-center gap-2">
              {products.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedProducts}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {seeding ? "Seeding..." : "Load Sample Items"}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-brand-700"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </button>
            </div>
          )}
        </div>

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <section className="space-y-3">
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center px-4">
                <ShoppingCart className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-bold text-slate-800">
                  No orders yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Incoming customer orders will appear here in real time.
                </p>
              </div>
            ) : (
              orders.map((order) => (
                <article
                  key={order.id}
                  className={`rounded-2xl border bg-white p-4 shadow-sm transition ${
                    order.status === "Pending"
                      ? "border-amber-300 ring-1 ring-amber-200/70"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900">
                          #{order.orderNumber}
                        </h3>
                        <StatusBadge status={order.status} />
                        <span className="text-[11px] font-medium text-slate-400">
                          {formatDateTime(order.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-slate-800">
                        {order.customerName} •{" "}
                        <a
                          href={`tel:${order.phone}`}
                          className="text-brand-700 hover:underline"
                        >
                          {order.phone}
                        </a>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {order.address}
                      </p>
                      {order.notes && (
                        <p className="mt-1 inline-block rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                          Note: {order.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <p className="text-lg font-extrabold text-slate-900">
                        {formatINR(order.total)}{" "}
                        <span className="text-[11px] font-bold text-slate-400">
                          COD
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <select
                          aria-label={`Update status for ${order.orderNumber}`}
                          value={order.status}
                          onChange={(e) =>
                            updateOrderStatus(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:border-brand-600 focus:outline-none"
                        >
                          {ALL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => exportOrderToExcel(order)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5" />
                          Excel
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                    {order.items.map((item, idx) => (
                      <span
                        key={`${item.productId}-${idx}`}
                        className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 border border-slate-200/80"
                      >
                        <strong>{item.qty}×</strong> {item.name} ({item.unit}) —{" "}
                        {formatINR(item.price * item.qty)}
                      </span>
                    ))}
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* INVENTORY TAB */}
        {tab === "inventory" && (
          <section className="space-y-3">
            {/* Hidden inputs for bulk Excel & photo matching */}
            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleBulkExcelImport}
              className="hidden"
            />
            <input
              ref={photosInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleBulkPhotoMatch}
              className="hidden"
            />

            {/* Toolbar */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInv}
                  onChange={(e) => setSearchInv(e.target.value)}
                  placeholder="Filter inventory..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={downloadProductImportTemplate}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Template
                </button>
                <button
                  type="button"
                  disabled={importingExcel}
                  onClick={() => excelInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                >
                  {importingExcel ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {importingExcel ? "Importing..." : "Import Excel"}
                </button>
                <button
                  type="button"
                  disabled={matchingPhotos}
                  onClick={() => photosInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-60"
                >
                  {matchingPhotos ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Images className="h-3.5 w-3.5" />
                  )}
                  {matchingPhotos ? "Matching..." : "Match Photos"}
                </button>
              </div>
            </div>

            {bulkMessage && (
              <div
                className={`flex items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                  bulkMessage.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                <span>{bulkMessage.text}</span>
                <button
                  type="button"
                  onClick={() => setBulkMessage(null)}
                  aria-label="Dismiss message"
                  className="rounded p-0.5 hover:bg-black/5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-bold">Product</th>
                      <th className="px-4 py-3 font-bold">Category</th>
                      <th className="px-4 py-3 font-bold">Price</th>
                      <th className="px-4 py-3 font-bold">Stock</th>
                      <th className="px-4 py-3 font-bold">In Stock</th>
                      <th className="px-4 py-3 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((product) => {
                      const available = product.isAvailable && product.stock > 0;
                      return (
                        <tr
                          key={product.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                                <ProductImage
                                  src={product.imageUrl}
                                  alt={product.name}
                                  category={product.category}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-bold text-slate-900">
                                  {product.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {product.unit}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {product.category}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-slate-900">
                            {formatINR(product.price)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                product.stock === 0
                                  ? "bg-red-100 text-red-700"
                                  : product.stock <= 5
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {product.stock}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={available}
                              onClick={() => handleToggleStock(product)}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                available ? "bg-brand-600" : "bg-slate-300"
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                  available ? "translate-x-6" : "translate-x-1"
                                }`}
                              />
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(product);
                                  setModalOpen(true);
                                }}
                                aria-label={`Edit ${product.name}`}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product)}
                                aria-label={`Delete ${product.name}`}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-12 text-center text-xs text-slate-500"
                        >
                          No products match your filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>

      {modalOpen && (
        <ProductFormModal
          key={editingProduct?.id ?? "new"}
          isOpen={modalOpen}
          initialProduct={editingProduct}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}
