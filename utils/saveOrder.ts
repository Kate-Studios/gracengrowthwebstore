// utils/saveOrder.ts
// Saves a confirmed order to Firestore after Stripe webhook fires.
// Uses Firebase Admin SDK — server only, never runs in the browser.

import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

interface SaveOrderParams {
  email: string;
  productId: string;
  sessionId: string;
  userId?: string; // only present if user has an account
}

export async function saveOrder(data: SaveOrderParams): Promise<void> {
  // Check if this session ID was already saved (prevents duplicate orders
  // if Stripe retries the webhook — this WILL happen in production)
  const existing = await adminDb
    .collection("orders")
    .where("stripeSessionId", "==", data.sessionId)
    .limit(1)
    .get();

  if (!existing.empty) {
    console.log("Order already saved for session:", data.sessionId);
    return; // idempotent — safe to call multiple times
  }

  await adminDb.collection("orders").add({
    email: data.email.toLowerCase(), // normalize so "User@email.com" matches "user@email.com"
    productId: data.productId,
    stripeSessionId: data.sessionId,
    status: "paid",
    userId: data.userId ?? null,
    createdAt: FieldValue.serverTimestamp(),
  });

  console.log("Order saved for:", data.email, data.productId);
}