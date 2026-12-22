// ============================================
// utils/logWebhookEvent.ts
// Logs every Stripe webhook event to Firestore
// Prevents duplicate processing using event_id
// Critical for debugging failed payments
// ============================================

import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

// Check if we've already processed this Stripe event
export async function isWebhookEventProcessed(
  eventId: string
): Promise<boolean> {
  const snapshot = await adminDb
    .collection("webhook_events")
    .where("eventId", "==", eventId)
    .where("processed", "==", true)
    .limit(1)
    .get();

  return !snapshot.empty;
}

// Log the event and mark it as processed
export async function logWebhookEvent(
  eventId: string,
  type: string
): Promise<void> {
  await adminDb.collection("webhook_events").add({
    eventId,
    type,
    processed: true,
    createdAt: FieldValue.serverTimestamp(),
  });
}