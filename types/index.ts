// ============================================
// types/index.ts
// Central type definitions for the entire app
// ============================================

// ------------------
// PRODUCT
// ------------------
export type ProductStatus = "draft" | "active";
export type ProductType = "digital" | "physical";

export interface Product {
  id: string;
  slug: string;
  title: string;
  description: string;
  price: number;          // in cents (e.g. 1900 = $19.00)
  filePath?: string;      // only for digital products
  fileSize?: string;      // e.g. "2.4 MB"
  version?: string;       // e.g. "1.2"
  type: ProductType;
  status: ProductStatus;
  active: boolean;
  updatedAt: string;
  image?: string;         // product thumbnail URL
  featured?: boolean;     // show on homepage
}

// ------------------
// USER
// ------------------
export interface User {
  id: string;
  email: string;
  createdAt: string;
  emailVerified: boolean;
}

// ------------------
// ORDER
// ------------------
export type OrderStatus =
  | "pending"
  | "paid"
  | "refunded"
  | "disputed"
  | "access_revoked";

export interface Order {
  id: string;
  userId?: string;          // null for guest purchases
  email: string;
  productId: string;
  stripeSessionId: string;
  paymentIntentId: string;
  amountPaid: number;       // in cents
  status: OrderStatus;
  createdAt: string;
}

// ------------------
// WEBHOOK EVENT LOG
// Prevents duplicate webhook processing
// ------------------
export interface WebhookEvent {
  id: string;
  eventId: string;          // Stripe event ID (used for deduplication)
  type: string;             // e.g. "checkout.session.completed"
  processed: boolean;
  createdAt: string;
}

// ------------------
// DOWNLOAD LOG
// Tracks every download attempt
// ------------------
export interface DownloadLog {
  id: string;
  email: string;
  productId: string;
  timestamp: string;
  ipAddress?: string;
  success: boolean;
}

// ------------------
// API RESPONSES
// ------------------
export interface ApiError {
  error: string;
  status: number;
}

export interface CheckoutResponse {
  url: string;
}

export interface DownloadResponse {
  url: string;
  expiresAt: string;
}

// ------------------
// CART (for future use)
// ------------------
export interface CartItem {
  productId: string;
  quantity: number;
}