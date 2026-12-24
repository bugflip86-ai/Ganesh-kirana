import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  getDocs,
  where,
  runTransaction,
  limit,
  getDoc,
  writeBatch,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "./firebase";
import { SEED_PRODUCTS } from "./seedData";
import {
  CartItem,
  Order,
  OrderFormInput,
  OrderStatus,
  Product,
} from "@/types";
import { calculateDeliveryFee, generateOrderNumber } from "./utils";

const LOCAL_PRODUCTS_KEY = "ganesh_kirana_demo_products";
const LOCAL_ORDERS_KEY = "ganesh_kirana_demo_orders";
const LOCAL_SYNC_EVENT = "ganesh_kirana_demo_sync";

function emitLocalSync() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LOCAL_SYNC_EVENT));
  }
}

function readLocalProducts(): Product[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_PRODUCTS_KEY);
    if (!raw) {
      const seeded: Product[] = SEED_PRODUCTS.map((p, idx) => ({
        ...p,
        id: `demo-prod-${idx + 1}`,
      }));
      window.localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as Product[];
  } catch {
    return [];
  }
}

function writeLocalProducts(products: Product[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));
  emitLocalSync();
}

function readLocalOrders(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Order[];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders: Order[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
  emitLocalSync();
}

function mapDocToProduct(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    name: String(data.name ?? ""),
    category: (data.category as Product["category"]) ?? "Staples & Atta",
    unit: String(data.unit ?? ""),
    price: Number(data.price ?? 0),
    stock: Number(data.stock ?? 0),
    imageUrl: data.imageUrl ? String(data.imageUrl) : "",
    isAvailable: Boolean(data.isAvailable ?? true),
    createdAt: Number(data.createdAt ?? Date.now()),
  };
}

function mapDocToOrder(id: string, data: Record<string, unknown>): Order {
  return {
    id,
    orderNumber: String(data.orderNumber ?? id),
    customerName: String(data.customerName ?? ""),
    phone: String(data.phone ?? ""),
    address: String(data.address ?? ""),
    notes: data.notes ? String(data.notes) : "",
    items: Array.isArray(data.items) ? (data.items as Order["items"]) : [],
    subtotal: Number(data.subtotal ?? 0),
    deliveryFee: Number(data.deliveryFee ?? 0),
    total: Number(data.total ?? 0),
    paymentMethod: "COD",
    status: (data.status as OrderStatus) ?? "Pending",
    createdAt: Number(data.createdAt ?? Date.now()),
  };
}

// ---------------------------------------------------------------------------
// PRODUCTS
// ---------------------------------------------------------------------------

export function subscribeProducts(
  onUpdate: (products: Product[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, "products"), orderBy("createdAt", "desc"));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) =>
          mapDocToProduct(d.id, d.data() as Record<string, unknown>)
        );
        onUpdate(list);
      },
      (err) => {
        onError?.(err);
      }
    );
  }

  // Demo mode fallback
  const load = () => {
    const list = readLocalProducts().sort((a, b) => b.createdAt - a.createdAt);
    onUpdate(list);
  };
  load();
  const handler = () => load();
  if (typeof window !== "undefined") {
    window.addEventListener(LOCAL_SYNC_EVENT, handler);
    window.addEventListener("storage", handler);
  }
  return () => {
    if (typeof window !== "undefined") {
      window.removeEventListener(LOCAL_SYNC_EVENT, handler);
      window.removeEventListener("storage", handler);
    }
  };
}

export async function addProduct(
  input: Omit<Product, "id" | "createdAt">
): Promise<string> {
  const payload = {
    ...input,
    price: Number(input.price),
    stock: Math.max(0, Math.floor(Number(input.stock))),
    imageUrl: input.imageUrl?.trim() || "",
    createdAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, "products"), payload);
    return ref.id;
  }

  const list = readLocalProducts();
  const id = `demo-prod-${Date.now()}`;
  writeLocalProducts([{ id, ...payload }, ...list]);
  return id;
}

export async function bulkAddProducts(
  items: Omit<Product, "id" | "createdAt">[]
): Promise<number> {
  if (items.length === 0) return 0;
  const now = Date.now();

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const chunkSize = 400; // safely under Firestore 500-op batch limit
    for (let i = 0; i < items.length; i += chunkSize) {
      const batch = writeBatch(firestore);
      const chunk = items.slice(i, i + chunkSize);
      chunk.forEach((item, idx) => {
        const ref = doc(collection(firestore, "products"));
        batch.set(ref, {
          name: item.name.trim(),
          category: item.category,
          unit: item.unit.trim() || "1 pc",
          price: Number(item.price),
          stock: Math.max(0, Math.floor(Number(item.stock))),
          imageUrl: item.imageUrl?.trim() || "",
          isAvailable: Boolean(item.isAvailable),
          createdAt: now + i + idx,
        });
      });
      await batch.commit();
    }
    return items.length;
  }

  const existing = readLocalProducts();
  const created: Product[] = items.map((item, idx) => ({
    ...item,
    id: `demo-prod-${now}-${idx}`,
    name: item.name.trim(),
    unit: item.unit.trim() || "1 pc",
    price: Number(item.price),
    stock: Math.max(0, Math.floor(Number(item.stock))),
    imageUrl: item.imageUrl?.trim() || "",
    createdAt: now + idx,
  }));
  writeLocalProducts([...created, ...existing]);
  return created.length;
}

export async function updateProduct(
  id: string,
  updates: Partial<Omit<Product, "id" | "createdAt">>
): Promise<void> {
  const sanitized = { ...updates };
  if (sanitized.price !== undefined) sanitized.price = Number(sanitized.price);
  if (sanitized.stock !== undefined)
    sanitized.stock = Math.max(0, Math.floor(Number(sanitized.stock)));
  if (sanitized.imageUrl !== undefined)
    sanitized.imageUrl = sanitized.imageUrl.trim();

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, "products", id), sanitized);
    return;
  }

  const list = readLocalProducts().map((p) =>
    p.id === id ? { ...p, ...sanitized } : p
  );
  writeLocalProducts(list);
}

export async function deleteProduct(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, "products", id));
    return;
  }

  const list = readLocalProducts().filter((p) => p.id !== id);
  writeLocalProducts(list);
}

export async function seedSampleProducts(): Promise<number> {
  if (isFirebaseConfigured && db) {
    const existing = await getDocs(query(collection(db, "products"), limit(1)));
    if (!existing.empty) return 0;

    let count = 0;
    for (const item of SEED_PRODUCTS) {
      await addDoc(collection(db, "products"), item);
      count++;
    }
    return count;
  }

  const current = readLocalProducts();
  if (current.length > 0) return 0;
  const seeded: Product[] = SEED_PRODUCTS.map((p, idx) => ({
    ...p,
    id: `demo-prod-${idx + 1}`,
  }));
  writeLocalProducts(seeded);
  return seeded.length;
}

// ---------------------------------------------------------------------------
// ORDERS
// ---------------------------------------------------------------------------

export async function placeOrder(
  cartItems: CartItem[],
  form: OrderFormInput
): Promise<Order> {
  if (cartItems.length === 0) {
    throw new Error("Your cart is empty.");
  }

  const subtotal = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const deliveryFee = calculateDeliveryFee(subtotal);
  const total = subtotal + deliveryFee;
  const orderNumber = generateOrderNumber();
  const createdAt = Date.now();

  const orderItems = cartItems.map((i) => ({
    productId: i.productId,
    name: i.name,
    unit: i.unit,
    price: i.price,
    qty: i.qty,
  }));

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const orderDocRef = doc(firestore, "orders", orderNumber);

    const newOrder: Order = {
      id: orderNumber,
      orderNumber,
      customerName: form.customerName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      notes: form.notes?.trim() || "",
      items: orderItems,
      subtotal,
      deliveryFee,
      total,
      paymentMethod: "COD",
      status: "Pending",
      createdAt,
    };

    await runTransaction(firestore, async (transaction) => {
      // Read existing order + all products first (Firestore transaction requirement)
      const [existingOrderSnap, ...productSnaps] = await Promise.all([
        transaction.get(orderDocRef),
        ...cartItems.map((item) =>
          transaction.get(doc(firestore, "products", item.productId))
        ),
      ]);

      if (existingOrderSnap.exists()) {
        throw new Error(
          "Could not generate a unique order ID. Please tap Place Order again."
        );
      }

      for (let i = 0; i < cartItems.length; i++) {
        const snap = productSnaps[i];
        const cartItem = cartItems[i];
        if (!snap.exists()) {
          throw new Error(`"${cartItem.name}" is no longer available.`);
        }
        const data = snap.data() as Record<string, unknown>;
        const currentStock = Number(data.stock ?? 0);
        const isAvailable = Boolean(data.isAvailable ?? true);
        if (!isAvailable || currentStock < cartItem.qty) {
          throw new Error(
            `Only ${currentStock} left in stock for "${cartItem.name}".`
          );
        }
      }

      // Decrement stock
      for (let i = 0; i < cartItems.length; i++) {
        const snap = productSnaps[i];
        const cartItem = cartItems[i];
        const data = snap.data() as Record<string, unknown>;
        const nextStock = Math.max(0, Number(data.stock ?? 0) - cartItem.qty);
        transaction.update(doc(firestore, "products", cartItem.productId), {
          stock: nextStock,
          ...(nextStock === 0 ? { isAvailable: false } : {}),
        });
      }

      // Save order using readable orderNumber as doc ID for fast /export/[orderId]
      transaction.set(orderDocRef, {
        orderNumber: newOrder.orderNumber,
        customerName: newOrder.customerName,
        phone: newOrder.phone,
        address: newOrder.address,
        notes: newOrder.notes,
        items: newOrder.items,
        subtotal: newOrder.subtotal,
        deliveryFee: newOrder.deliveryFee,
        total: newOrder.total,
        paymentMethod: "COD",
        status: "Pending",
        createdAt: newOrder.createdAt,
      });
    });

    return newOrder;
  }

  // Demo mode fallback
  const products = readLocalProducts();
  for (const item of cartItems) {
    const prod = products.find((p) => p.id === item.productId);
    if (!prod || !prod.isAvailable || prod.stock < item.qty) {
      throw new Error(
        `Insufficient stock for "${item.name}". Please adjust quantity.`
      );
    }
  }

  const updatedProducts = products.map((p) => {
    const cartItem = cartItems.find((i) => i.productId === p.id);
    if (!cartItem) return p;
    const nextStock = Math.max(0, p.stock - cartItem.qty);
    return {
      ...p,
      stock: nextStock,
      isAvailable: nextStock === 0 ? false : p.isAvailable,
    };
  });

  const newOrder: Order = {
    id: orderNumber,
    orderNumber,
    customerName: form.customerName.trim(),
    phone: form.phone.trim(),
    address: form.address.trim(),
    notes: form.notes?.trim() || "",
    items: orderItems,
    subtotal,
    deliveryFee,
    total,
    paymentMethod: "COD",
    status: "Pending",
    createdAt,
  };

  writeLocalProducts(updatedProducts);
  writeLocalOrders([newOrder, ...readLocalOrders()]);
  return newOrder;
}

export function subscribeOrders(
  onUpdate: (orders: Order[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) =>
          mapDocToOrder(d.id, d.data() as Record<string, unknown>)
        );
        onUpdate(list);
      },
      (err) => onError?.(err)
    );
  }

  const load = () => {
    const list = readLocalOrders().sort((a, b) => b.createdAt - a.createdAt);
    onUpdate(list);
  };
  load();
  const handler = () => load();
  if (typeof window !== "undefined") {
    window.addEventListener(LOCAL_SYNC_EVENT, handler);
    window.addEventListener("storage", handler);
  }
  return () => {
    if (typeof window !== "undefined") {
      window.removeEventListener(LOCAL_SYNC_EVENT, handler);
      window.removeEventListener("storage", handler);
    }
  };
}

export function subscribeOrderById(
  orderId: string,
  onUpdate: (order: Order | null) => void,
  onError?: (err: Error) => void
): () => void {
  const normalized = orderId.trim().toUpperCase();

  if (isFirebaseConfigured && db) {
    const ref = doc(db, "orders", normalized);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onUpdate(null);
          return;
        }
        onUpdate(mapDocToOrder(snap.id, snap.data() as Record<string, unknown>));
      },
      (err) => onError?.(err)
    );
  }

  const load = () => {
    const found =
      readLocalOrders().find(
        (o) =>
          o.orderNumber.toUpperCase() === normalized ||
          o.id.toUpperCase() === normalized
      ) ?? null;
    onUpdate(found);
  };
  load();
  const handler = () => load();
  if (typeof window !== "undefined") {
    window.addEventListener(LOCAL_SYNC_EVENT, handler);
    window.addEventListener("storage", handler);
  }
  return () => {
    if (typeof window !== "undefined") {
      window.removeEventListener(LOCAL_SYNC_EVENT, handler);
      window.removeEventListener("storage", handler);
    }
  };
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const normalized = orderId.trim().toUpperCase();

  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, "orders", normalized));
    if (snap.exists()) {
      return mapDocToOrder(snap.id, snap.data() as Record<string, unknown>);
    }
    // Fallback query by orderNumber field
    const q = query(
      collection(db, "orders"),
      where("orderNumber", "==", normalized),
      limit(1)
    );
    const qs = await getDocs(q);
    if (!qs.empty) {
      const d = qs.docs[0];
      return mapDocToOrder(d.id, d.data() as Record<string, unknown>);
    }
    return null;
  }

  return (
    readLocalOrders().find(
      (o) =>
        o.orderNumber.toUpperCase() === normalized ||
        o.id.toUpperCase() === normalized
    ) ?? null
  );
}

export async function searchOrdersByPhone(phone: string): Promise<Order[]> {
  const cleaned = phone.replace(/\D/g, "");
  if (!cleaned) return [];

  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, "orders"),
      where("phone", "==", cleaned)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToOrder(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  return readLocalOrders()
    .filter((o) => o.phone.replace(/\D/g, "") === cleaned)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, "orders", orderId), { status });
    return;
  }

  const list = readLocalOrders().map((o) =>
    o.id === orderId || o.orderNumber === orderId ? { ...o, status } : o
  );
  writeLocalOrders(list);
}
