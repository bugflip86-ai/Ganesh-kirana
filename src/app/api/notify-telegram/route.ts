import { NextResponse } from "next/server";
import { Order } from "@/types";

function escapeHtml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getSafeOrigin(req: Request): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  const headerOrigin = (req.headers.get("origin") || "").trim();
  const candidate = (configured || headerOrigin).replace(/\/$/, "");
  if (candidate.startsWith("https://") || candidate.startsWith("http://")) {
    return candidate;
  }
  return "";
}

export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    // Gracefully skip when Telegram credentials are not configured
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await req.json()) as {
      order?: Order;
    };

    const order = body?.order;
    if (
      !order ||
      !order.orderNumber ||
      !Array.isArray(order.items) ||
      order.items.length === 0 ||
      order.items.length > 50
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid order payload" },
        { status: 400 }
      );
    }

    const origin = getSafeOrigin(req);
    const itemLines = order.items
      .map(
        (item, idx) =>
          `${idx + 1}. ${escapeHtml(item.name)} (${escapeHtml(item.unit)}) × ${item.qty} = ₹${item.price * item.qty}`
      )
      .join("\n");

    const exportUrl = origin
      ? `${origin}/export/${encodeURIComponent(order.orderNumber)}`
      : null;

    const message = [
      `🛒 <b>NEW ORDER - GANESH KIRANA</b>`,
      `━━━━━━━━━━━━━━━━━━`,
      `<b>Order ID:</b> ${escapeHtml(order.orderNumber)}`,
      `<b>Customer:</b> ${escapeHtml(order.customerName)}`,
      `<b>Phone:</b> ${escapeHtml(order.phone)}`,
      `<b>Address:</b> ${escapeHtml(order.address)}`,
      order.notes ? `<b>Notes:</b> ${escapeHtml(order.notes)}` : null,
      ``,
      `<b>Items Ordered:</b>`,
      itemLines,
      ``,
      `Subtotal: ₹${order.subtotal}`,
      `Delivery: ${order.deliveryFee === 0 ? "FREE" : `₹${order.deliveryFee}`}`,
      `<b>Total (COD): ₹${order.total}</b>`,
      `━━━━━━━━━━━━━━━━━━`,
      exportUrl
        ? `📥 <a href="${exportUrl}">Download Excel (.xlsx)</a>`
        : null,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");

    const tgRes = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!tgRes.ok) {
      const errText = await tgRes.text();
      return NextResponse.json(
        { ok: false, error: errText },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}
