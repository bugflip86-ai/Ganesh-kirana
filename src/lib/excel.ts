import * as XLSX from "xlsx";
import { CartItem, Order } from "@/types";
import { formatDateTime } from "./utils";

function setColumnWidths(ws: XLSX.WorkSheet, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  ws["!cols"] = keys.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...rows.map((r) => String(r[key] ?? "").length)
    );
    return { wch: Math.min(Math.max(maxLen + 3, 12), 42) };
  });
}

export function exportCartToExcel(
  items: CartItem[],
  subtotal: number,
  deliveryFee: number,
  total: number
) {
  const rows = items.map((item, idx) => ({
    "S.No": idx + 1,
    "Item Name": item.name,
    Category: item.category,
    Unit: item.unit,
    Qty: item.qty,
    "Unit Price (₹)": item.price,
    "Line Total (₹)": item.price * item.qty,
  }));

  rows.push({
    "S.No": "" as unknown as number,
    "Item Name": "Subtotal",
    Category: "" as unknown as CartItem["category"],
    Unit: "",
    Qty: "" as unknown as number,
    "Unit Price (₹)": "" as unknown as number,
    "Line Total (₹)": subtotal,
  });
  rows.push({
    "S.No": "" as unknown as number,
    "Item Name": "Delivery Fee",
    Category: "" as unknown as CartItem["category"],
    Unit: "",
    Qty: "" as unknown as number,
    "Unit Price (₹)": "" as unknown as number,
    "Line Total (₹)": deliveryFee,
  });
  rows.push({
    "S.No": "" as unknown as number,
    "Item Name": "Grand Total (COD)",
    Category: "" as unknown as CartItem["category"],
    Unit: "",
    Qty: "" as unknown as number,
    "Unit Price (₹)": "" as unknown as number,
    "Line Total (₹)": total,
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  setColumnWidths(ws, rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Cart");

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Ganesh_Kirana_Cart_${stamp}.xlsx`);
}

function orderToRows(order: Order) {
  const formattedDate = formatDateTime(order.createdAt);
  return order.items.map((item) => ({
    "Order ID": order.orderNumber,
    "Customer Name": order.customerName,
    Phone: order.phone,
    Address: order.address,
    "Item Name": item.name,
    Unit: item.unit,
    Qty: item.qty,
    "Unit Price": item.price,
    "Line Total": item.price * item.qty,
    "Order Total": order.total,
    "Payment Method (COD)": order.paymentMethod,
    Status: order.status,
    "Date/Time": formattedDate,
  }));
}

export function exportOrderToExcel(order: Order) {
  const rows = orderToRows(order);
  const ws = XLSX.utils.json_to_sheet(rows);
  setColumnWidths(ws, rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Order_${order.orderNumber}`);
  XLSX.writeFile(wb, `Ganesh_Kirana_Order_${order.orderNumber}.xlsx`);
}

export function exportOrdersToExcel(orders: Order[], filenameLabel?: string) {
  const rows = orders.flatMap(orderToRows);
  if (rows.length === 0) return;

  const ws = XLSX.utils.json_to_sheet(rows);
  setColumnWidths(ws, rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Orders");

  const label = filenameLabel ?? new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Ganesh_Kirana_Orders_${label}.xlsx`);
}
