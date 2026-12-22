// ============================================
// utils/verifyOrder.ts
// Checks Firestore to confirm a paid order exists
// for a given email + productId combination
// This is the gatekeeper for all downloads
// ============================================

import { adminDb } from "@/lib/firebase-admin";

export async function verifyOrder(
  email: string,
  productId: string
): Promise<boolean> {
  const snapshot = await adminDb
    .collection("orders")
    .where("email", "==", email)
    .where("productId", "==", productId)
    .where("status", "==", "paid")
    .limit(1)
    .get();

  return !snapshot.empty;
}