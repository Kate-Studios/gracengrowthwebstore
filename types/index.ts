export type ProductStatus = "draft" | "active";

export interface Product {
  id: string;
  slug: string;
  title: string;
  description: string;
  price: number;       // in cents — e.g. 1900 = $19.00
  filePath: string;    // path inside Firebase Storage
  status: ProductStatus;
  preview?: string;    // optional preview image URL
  features?: string[]; // what's included bullet points
}

export interface Order {
  id?: string;
  email: string;
  productId: string;
  stripeSessionId: string;
  status: "paid" | "refunded";
  createdAt?: unknown; // Firebase server timestamp
  userId?: string;     // null for guest orders
}

export interface User {
  id: string;
  email: string;
  createdAt?: unknown;
}