// ============================================
// utils/paymentState.ts
// Server-side refund and dispute protection
// Prevents revoked purchases from being restored
// ============================================

import "server-only";

import { adminDb } from "@/lib/firebase-admin";
import {
  FieldValue,
  Transaction,
} from "firebase-admin/firestore";

// ------------------
// PAYMENT STATE TYPES
// ------------------

export type PaymentBlockReason =
  | "refunded"
  | "disputed"
  | "access_revoked";

export interface BlockPaymentInput {
  paymentIntentId: string;
  reason: PaymentBlockReason;
  eventId: string;
  livemode: boolean;
}

// ------------------
// PAYMENT STATE DOCUMENT
// ------------------

export function getPaymentStateRef(
  paymentIntentId: string
) {
  if (!/^pi_[a-zA-Z0-9]+$/.test(paymentIntentId)) {
    throw new Error("Invalid payment intent ID.");
  }

  return adminDb
    .collection("payment_states")
    .doc(paymentIntentId);
}

// ------------------
// BLOCK PAYMENT ACCESS
// ------------------

export async function blockPaymentAccess(
  transaction: Transaction,
  data: BlockPaymentInput
): Promise<void> {
  const paymentStateRef = getPaymentStateRef(
    data.paymentIntentId
  );

  const ordersQuery = adminDb
    .collection("orders")
    .where(
      "paymentIntentId",
      "==",
      data.paymentIntentId
    );

  // Complete all reads before performing writes.
  const existingState = await transaction.get(
    paymentStateRef
  );

  const orders = await transaction.get(ordersQuery);

  if (
    existingState.exists &&
    existingState.data()?.livemode !== data.livemode
  ) {
    throw new Error("Payment environment mismatch.");
  }

  for (const order of orders.docs) {
    if (order.data().livemode !== data.livemode) {
      throw new Error("Order environment mismatch.");
    }
  }

  // A refund takes precedence over a dispute.
  const existingReason = existingState.data()?.reason;

  const reason: PaymentBlockReason =
    existingReason === "refunded"
      ? "refunded"
      : data.reason;

  // Record the blocked payment even if its
  // corresponding order does not exist yet.
  transaction.set(
    paymentStateRef,
    {
      paymentIntentId: data.paymentIntentId,
      accessBlocked: true,
      reason,
      livemode: data.livemode,
      lastEventId: data.eventId,
      updatedAt: FieldValue.serverTimestamp(),

      ...(!existingState.exists
        ? {
            createdAt: FieldValue.serverTimestamp(),
          }
        : {}),
    },
    { merge: true }
  );

  // Revoke every order associated with this payment.
  for (const order of orders.docs) {
    const status =
      order.data().status === "refunded"
        ? "refunded"
        : reason;

    transaction.update(order.ref, {
      status,
      accessRevokedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
}