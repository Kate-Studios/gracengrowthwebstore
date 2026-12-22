// ============================================
// services/payments.ts
// Server-side payment management
// Stores trusted checkout information
// ============================================

import "server-only";

import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

// ------------------
// CHECKOUT RECORD
// ------------------

export interface CheckoutRecordInput {
  stripeSessionId: string;
  productId: string;
  productTitle: string;
  productType: "digital" | "physical";
  email: string;
  userId: string | null;
  expectedAmount: number;
  currency: string;
  livemode: boolean;
}

// ------------------
// NORMALIZE EMAIL
// ------------------

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// ------------------
// SAVE CHECKOUT RECORD
// ------------------

export async function saveCheckoutRecord(
  data: CheckoutRecordInput
): Promise<void> {
  if (!/^cs_(test|live)_[a-zA-Z0-9]+$/.test(data.stripeSessionId)) {
    throw new Error("Invalid Stripe session ID.");
  }

  if (
    !Number.isSafeInteger(data.expectedAmount) ||
    data.expectedAmount <= 0
  ) {
    throw new Error("Invalid checkout amount.");
  }

  const email = normalizeEmail(data.email);
  const currency = data.currency.toLowerCase();

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Invalid customer email.");
  }

  if (currency !== "usd") {
    throw new Error("Unsupported payment currency.");
  }

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(data.productId)) {
    throw new Error("Invalid product ID.");
  }

  if (
    data.productType !== "digital" &&
    data.productType !== "physical"
  ) {
    throw new Error("Invalid product type.");
  }

  if (
    data.stripeSessionId.startsWith("cs_live_") !==
    data.livemode
  ) {
    throw new Error("Stripe environment mismatch.");
  }

  const checkoutRef = adminDb
    .collection("checkout_sessions")
    .doc(data.stripeSessionId);

  await adminDb.runTransaction(async (transaction) => {
    const existing = await transaction.get(checkoutRef);

    if (existing.exists) {
      const record = existing.data();

      // Never overwrite the original checkout terms.
      if (
        !record ||
        record.stripeSessionId !== data.stripeSessionId ||
        record.productId !== data.productId ||
        record.productTitle !== data.productTitle ||
        record.productType !== data.productType ||
        record.email !== email ||
        record.userId !== data.userId ||
        record.expectedAmount !== data.expectedAmount ||
        record.currency !== currency ||
        record.livemode !== data.livemode
      ) {
        throw new Error("Checkout record conflict.");
      }

      return;
    }

    transaction.create(checkoutRef, {
      stripeSessionId: data.stripeSessionId,
      productId: data.productId,
      productTitle: data.productTitle,
      productType: data.productType,
      email,
      userId: data.userId,
      expectedAmount: data.expectedAmount,
      currency,
      livemode: data.livemode,
      status: "pending",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}