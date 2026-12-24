export type ProductCategory =
  | "Dairy & Bread"
  | "Snacks & Drinks"
  | "Staples & Atta"
  | "Personal Care"
  | "Household";

export const PRODUCT_CATEGORIES: ("All" | ProductCategory)[] = [
  "All",
  "Dairy & Bread",
  "Snacks & Drinks",
  "Staples & Atta",
  "Personal Care",
  "Household",
];

export type OrderStatus =
  | "Pending"
  | "Packed"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled";

export const ORDER_STATUS_STEPS: {
  status: Exclude<OrderStatus, "Cancelled">;
  label: string;
  subtitle: string;
}[] = [
  { status: "Pending", label: "Order Placed", subtitle: "Received by Ganesh Kirana" },
  { status: "Packed", label: "Packed", subtitle: "Being packed at Ganesh Kirana" },
  { status: "Out for Delivery", label: "Out for Delivery", subtitle: "On the way to your doorstep" },
  { status: "Delivered", label: "Delivered", subtitle: "Cash collected • Thank you!" },
];

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  unit: string;
  price: number;
  stock: number;
  imageUrl?: string;
  isAvailable: boolean;
  createdAt: number;
}

export interface CartItem {
  productId: string;
  name: string;
  category: ProductCategory;
  unit: string;
  price: number;
  qty: number;
  imageUrl?: string;
  maxStock: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  unit: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: "COD";
  status: OrderStatus;
  createdAt: number;
}

export interface OrderFormInput {
  customerName: string;
  phone: string;
  address: string;
  notes?: string;
}

export const FREE_DELIVERY_THRESHOLD = 199;
export const DELIVERY_FEE = 20;
