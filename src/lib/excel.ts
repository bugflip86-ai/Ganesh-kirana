import * as XLSX from "xlsx";
import { CartItem, Order, Product, ProductCategory } from "@/types";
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

// ---------------------------------------------------------------------------
// BULK PRODUCT IMPORT (.xlsx / .csv)
// ---------------------------------------------------------------------------

const VALID_CATEGORIES: ProductCategory[] = [
  "Dairy & Bread",
  "Snacks & Drinks",
  "Staples & Atta",
  "Personal Care",
  "Household",
];

function matchCategory(raw: unknown): ProductCategory {
  const val = String(raw ?? "").trim().toLowerCase();
  if (!val) return "Staples & Atta";
  const exact = VALID_CATEGORIES.find((c) => c.toLowerCase() === val);
  if (exact) return exact;
  if (val.includes("dairy") || val.includes("milk") || val.includes("bread") || val.includes("paneer"))
    return "Dairy & Bread";
  if (val.includes("snack") || val.includes("drink") || val.includes("biscuit") || val.includes("tea") || val.includes("juice"))
    return "Snacks & Drinks";
  if (val.includes("personal") || val.includes("soap") || val.includes("shampoo") || val.includes("care"))
    return "Personal Care";
  if (val.includes("house") || val.includes("clean") || val.includes("detergent") || val.includes("wash"))
    return "Household";
  return "Staples & Atta";
}

function getField(row: Record<string, unknown>, keys: string[]): unknown {
  const lowerMap = new Map(
    Object.entries(row).map(([k, v]) => [k.trim().toLowerCase(), v])
  );
  for (const key of keys) {
    const val = lowerMap.get(key.toLowerCase());
    if (val !== undefined && String(val).trim() !== "") return val;
  }
  return "";
}

function parseBool(raw: unknown, fallback = true): boolean {
  const val = String(raw ?? "").trim().toLowerCase();
  if (!val) return fallback;
  if (["false", "no", "0", "out of stock", "unavailable", "off"].includes(val))
    return false;
  return true;
}

export function downloadProductImportTemplate() {
  const sampleRows = [
    {
      Name: "Amul Taaza Milk",
      Category: "Dairy & Bread",
      Unit: "500 ml",
      Price: 27,
      Stock: 30,
      "Image URL": "",
      Available: "Yes",
    },
    {
      Name: "Aashirvaad Shudh Chakki Atta",
      Category: "Staples & Atta",
      Unit: "5 kg",
      Price: 245,
      Stock: 20,
      "Image URL": "",
      Available: "Yes",
    },
    {
      Name: "Parle-G Gold Biscuits",
      Category: "Snacks & Drinks",
      Unit: "200 g",
      Price: 30,
      Stock: 40,
      "Image URL": "",
      Available: "Yes",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  setColumnWidths(ws, sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Products");
  XLSX.writeFile(wb, "Ganesh_Kirana_Products_Template.xlsx");
}

export interface ParsedImportResult {
  products: Omit<Product, "id" | "createdAt">[];
  skipped: number;
}

export async function parseProductsFromExcel(
  file: File
): Promise<ParsedImportResult> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return { products: [], skipped: 0 };

  const ws = wb.Sheets[firstSheet];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
    defval: "",
  });

  const products: Omit<Product, "id" | "createdAt">[] = [];
  let skipped = 0;

  for (const row of rows) {
    const name = String(
      getField(row, ["name", "product name", "item name", "product", "item"])
    ).trim();
    const unit = String(
      getField(row, ["unit", "weight", "size", "unit / weight", "unit/weight", "pack"])
    ).trim();
    const rawPrice = String(
      getField(row, ["price", "price (₹)", "mrp", "rate", "amount"])
    ).replace(/[^0-9.]/g, "");
    const price = Number(rawPrice);

    if (!name || !Number.isFinite(price) || price <= 0) {
      skipped++;
      continue;
    }

    const rawStock = String(
      getField(row, ["stock", "stock quantity", "qty", "quantity"])
    ).replace(/[^0-9]/g, "");
    const stock = rawStock === "" ? 10 : Math.max(0, Math.floor(Number(rawStock)));
    const imageUrl = String(
      getField(row, ["image url", "imageurl", "image", "photo", "photo url"])
    ).trim();
    const category = matchCategory(getField(row, ["category", "type", "group"]));
    const isAvailable = parseBool(
      getField(row, ["available", "isavailable", "in stock", "status"]),
      stock > 0
    );

    products.push({
      name,
      category,
      unit: unit || "1 pc",
      price,
      stock,
      imageUrl,
      isAvailable,
    });
  }

  return { products, skipped };
}
