// ============================================
// utils/logWebhookEvent.ts
// Server-side Stripe webhook event tracking
// Supports atomic event processing
// Uses deterministic Stripe event IDs
// ============================================

import "server-only";

import { adminDb } from "@/lib/firebase-admin";
import {
  FieldValue,
  Transaction,
} from "firebase-admin/firestore";

// ------------------
// EVENT DOCUMENT
// ------------------

export function getWebhookEventRef(eventId: string) {
  if (!/^evt_[a-zA-Z0-9]+$/.test(eventId)) {
    throw new Error("Invalid Stripe event ID.");
  }

  return adminDb
    .collection("webhook_events")
    .doc(eventId);
}

// ------------------
// CHECK EVENT INSIDE TRANSACTION
// ------------------

export async function hasProcessedWebhookEvent(
  transaction: Transaction,
  eventId: string
): Promise<boolean> {
  const eventRef = getWebhookEventRef(eventId);
  const snapshot = await transaction.get(eventRef);

  return (
    snapshot.exists &&
    snapshot.data()?.processed === true
  );
}

// ------------------
// RECORD PROCESSED EVENT
// ------------------

export interface ProcessedWebhookEventInput {
  eventId: string;
  type: string;
  livemode: boolean;
  stripeCreatedAt: number;
}

export function recordProcessedWebhookEvent(
  transaction: Transaction,
  data: ProcessedWebhookEventInput
): void {
  const eventRef = getWebhookEventRef(data.eventId);

  transaction.create(eventRef, {
    eventId: data.eventId,
    type: data.type,
    livemode: data.livemode,
    stripeCreatedAt: data.stripeCreatedAt,
    processed: true,
    createdAt: FieldValue.serverTimestamp(),
    processedAt: FieldValue.serverTimestamp(),
  });
}

// ------------------
// LEGACY COMPATIBILITY
// ------------------

// Temporarily retain these exports so the old
// webhook compiles, but prevent legacy processing.

export async function isWebhookEventProcessed(
  _eventId: string
): Promise<boolean> {
  throw new Error(
    "Legacy webhook processing is disabled."
  );
}

export async function logWebhookEvent(
  _eventId: string,
  _type: string
): Promise<void> {
  throw new Error(
    "Legacy webhook logging is disabled."
  );
}