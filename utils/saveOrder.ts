// ============================================
// utils/saveOrder.ts
// Server-side verified order creation
// Uses deterministic Stripe session IDs
// Prevents duplicate orders and access restoration
// ============================================

import "server-only";

import { adminDb } from "@/lib/firebase-admin";
import {
  FieldValue,
  Transaction,
} from "firebase-admin/firestore";

import { normalizeEmail } from "@/services/payments";

// ------------------
// ORDER INPUT
// ------------------

export interface VerifiedOrderInput {
  email: string;
  productId: string;
  stripeSessionId: string;
  paymentIntentId: string;
  amountPaid: number;
  currency: string;
  livemode: boolean;
  userId: string | null;
}

// ------------------
// ORDER DOCUMENT
// ------------------

export function getOrderRef(stripeSessionId: string) {
  if (!/^cs_(test|live)_[a-zA-Z0-9]+$/.test(stripeSessionId)) {
    throw new Error("Invalid Stripe session ID.");
  }

  return adminDb
    .collection("orders")
    .doc(stripeSessionId);
}

// ------------------
// CREATE VERIFIED ORDER
// ------------------

export async function createVerifiedOrder(
  transaction: Transaction,
  data: VerifiedOrderInput
): Promise<boolean> {
  const email = normalizeEmail(data.email);
  const currency = data.currency.toLowerCase();

  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Invalid customer email.");
  }

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(data.productId)) {
    throw new Error("Invalid product ID.");
  }

  if (!/^pi_[a-zA-Z0-9]+$/.test(data.paymentIntentId)) {
    throw new Error("Invalid payment intent ID.");
  }

  if (
    !Number.isSafeInteger(data.amountPaid) ||
    data.amountPaid <= 0
  ) {
    throw new Error("Invalid payment amount.");
  }

  if (currency !== "usd") {
    throw new Error("Unsupported currency.");
  }

  if (
    data.stripeSessionId.startsWith("cs_live_") !==
    data.livemode
  ) {
    throw new Error("Stripe environment mismatch.");
  }

  const orderRef = getOrderRef(data.stripeSessionId);

  const paymentStateRef = adminDb
    .collection("payment_states")
    .doc(data.paymentIntentId);

  // All database reads occur before writes.
  const existingOrder = await transaction.get(orderRef);
  const paymentState = await transaction.get(paymentStateRef);

  // Never grant access when a payment has been blocked.
  if (paymentState.exists) {
    const state = paymentState.data();

    if (!state || state.accessBlocked !== false) {
      return false;
    }
  }

  // Never overwrite an existing order.
  if (existingOrder.exists) {
    const order = existingOrder.data();

    if (
      !order ||
      order.stripeSessionId !== data.stripeSessionId ||
      order.paymentIntentId !== data.paymentIntentId ||
      order.productId !== data.productId ||
      order.amountPaid !== data.amountPaid ||
      order.currency !== currency ||
      order.livemode !== data.livemode
    ) {
      throw new Error("Existing order conflict.");
    }

    return false;
  }

  // Create the verified purchase.
  transaction.create(orderRef, {
    email,
    productId: data.productId,
    stripeSessionId: data.stripeSessionId,
    paymentIntentId: data.paymentIntentId,
    amountPaid: data.amountPaid,
    currency,
    livemode: data.livemode,
    userId: data.userId,

    status: "paid",
    paymentVerified: true,

    verifiedAt: FieldValue.serverTimestamp(),
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return true;
}

// ------------------
// DISABLE LEGACY ORDER CREATION
// ------------------

// Temporary compatibility function.
// Prevents the old webhook from creating
// orders without the new verification process.

export async function saveOrder(
  _data: unknown
): Promise<void> {
  throw new Error(
    "Legacy order creation is disabled. Use verified webhook processing."
  );
}