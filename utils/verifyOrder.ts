// utils/verifyOrder.ts
// Checks if a paid order exists for this email + product combination.
// Uses Firebase Admin SDK — server only.
// Called by the download route before issuing any download URL.

import { adminDb } from "@/lib/firebase-admin";

export async function verifyOrder(
  email: string,
  productId: string
): Promise<boolean> {
  const snapshot = await adminDb
    .collection("orders")
    .where("email", "==", email.toLowerCase())
    .where("productId", "==", productId)
    .where("status", "==", "paid")
    .limit(1)
    .get();

  return !snapshot.empty;
}