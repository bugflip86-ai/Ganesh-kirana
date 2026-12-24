import { Order, DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from "@/types";

export function formatINR(amount: number): string {
  return `₹${Number(amount).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function calculateDeliveryFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GK-${yy}${mm}${dd}-${suffix}`;
}

export function buildWhatsAppOrderUrl(order: Order, origin: string): string {
  const ownerNumber = (
    process.env.NEXT_PUBLIC_OWNER_WHATSAPP_NUMBER || "919999999999"
  ).replace(/\D/g, "");

  const itemLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.unit}) x ${item.qty} = ₹${item.price * item.qty}`
    )
    .join("\n");

  const exportUrl = `${origin}/export/${order.orderNumber}`;

  const message = [
    `🛒 *NEW ORDER - GANESH KIRANA*`,
    `━━━━━━━━━━━━━━━━━━`,
    `*Order ID:* ${order.orderNumber}`,
    `*Customer:* ${order.customerName}`,
    `*Phone:* ${order.phone}`,
    `*Address:* ${order.address}`,
    order.notes ? `*Notes:* ${order.notes}` : null,
    ``,
    `*Items Ordered:*`,
    itemLines,
    ``,
    `Subtotal: ₹${order.subtotal}`,
    `Delivery: ${order.deliveryFee === 0 ? "FREE" : `₹${order.deliveryFee}`}`,
    `*Total (COD): ₹${order.total}*`,
    `━━━━━━━━━━━━━━━━━━`,
    `📥 *1-Click Excel Download:*`,
    exportUrl,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  return `https://wa.me/${ownerNumber}?text=${encodeURIComponent(message)}`;
}

export function saveRecentOrderId(orderNumber: string) {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentOrderIds();
    const updated = [
      orderNumber,
      ...existing.filter((id) => id !== orderNumber),
    ].slice(0, 10);
    window.localStorage.setItem(
      "ganesh_kirana_recent_orders",
      JSON.stringify(updated)
    );
  } catch {
    // ignore storage errors
  }
}

export function getRecentOrderIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("ganesh_kirana_recent_orders");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isSameDay(timestamp: number, target = new Date()): boolean {
  const d = new Date(timestamp);
  return (
    d.getFullYear() === target.getFullYear() &&
    d.getMonth() === target.getMonth() &&
    d.getDate() === target.getDate()
  );
}
