// ============================================
// utils/saveOrder.ts
// Saves a verified order to Firestore
// Called only from the webhook handler
// Never called from the frontend
// ============================================

import { adminDb } from "@/lib/firebase-admin";
import { Order, OrderStatus } from "@/types";
import { FieldValue } from "firebase-admin/firestore";

interface SaveOrderInput {
  email: string;
  productId: string;
  stripeSessionId: string;
  paymentIntentId: string;
  amountPaid: number;
  userId?: string;
}

export async function saveOrder(data: SaveOrderInput): Promise<void> {
  const order: Omit<Order, "id"> = {
    email: data.email,
    productId: data.productId,
    stripeSessionId: data.stripeSessionId,
    paymentIntentId: data.paymentIntentId,
    amountPaid: data.amountPaid,
    status: "paid" as OrderStatus,
    createdAt: new Date().toISOString(),
    ...(data.userId && { userId: data.userId }),
  };

  await adminDb.collection("orders").add({
    ...order,
    createdAt: FieldValue.serverTimestamp(),
  });
}