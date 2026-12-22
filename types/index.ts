// ============================================
// types/index.ts
// Central type definitions for GraceNGrowth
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

  // Price in cents
  price: number;

  // Digital product information
  filePath?: string;
  fileSize?: string;
  version?: string;

  // Product classification
  type: ProductType;
  status: ProductStatus;

  // Retained for compatibility with existing pages
  active: boolean;

  updatedAt: string;
  image?: string;
  featured?: boolean;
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

  // Firebase account owner
  // Null or absent for guest purchases
  userId?: string | null;

  // Normalized customer email
  email: string;

  // Purchased product
  productId: string;

  // Stripe payment identifiers
  stripeSessionId: string;
  paymentIntentId: string;

  // Payment information
  amountPaid: number;
  currency?: string;
  status: OrderStatus;

  // Payment verification information
  paymentVerified?: boolean;
  verifiedAt?: string;

  // Order lifecycle timestamps
  createdAt: string;
  updatedAt?: string;
  refundedAt?: string;
  disputedAt?: string;
  accessRevokedAt?: string;

  // Guest purchase linking
  linkedAt?: string;
}

// ------------------
// WEBHOOK EVENT LOG
// ------------------

export interface WebhookEvent {
  id: string;

  // Unique Stripe event identifier
  eventId: string;

  type: string;
  processed: boolean;

  createdAt: string;
  processedAt?: string;
}

// ------------------
// DOWNLOAD LOG
// ------------------

export interface DownloadLog {
  id: string;

  // Verified Firebase account
  userId?: string;

  email: string;
  productId: string;
  timestamp: string;

  ipAddress?: string;
  success: boolean;

  reason?: string;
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
// CART
// ------------------

export interface CartItem {
  productId: string;
  quantity: number;
}