// services/emailQueue.ts

import "server-only";

import { randomUUID } from "node:crypto";
import { adminDb } from "@/lib/firebase-admin";
import {
  FieldValue,
  Timestamp,
  DocumentReference,
} from "firebase-admin/firestore";

import { sendPurchaseConfirmation } from "@/services/emails";

// ------------------
// CONFIGURATION
// ------------------

const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 5 * 60 * 1000;
const RETRY_WINDOW_MS = 20 * 60 * 60 * 1000;
const BATCH_SIZE = 10;

// ------------------
// TYPES
// ------------------

interface QueuedEmail {
  type: "purchase_confirmation";
  email: string;
  productId: string;
  productTitle: string;
  stripeSessionId: string;
  livemode: boolean;
  attempts: number;
  lockId: string;
}

type ProcessingResult =
  | "sent"
  | "retry"
  | "failed"
  | "skipped";

// ------------------
// CLAIM EMAIL
// ------------------

async function claimEmail(
  ref: DocumentReference,
  livemode: boolean
): Promise<QueuedEmail | null> {
  const lockId = randomUUID();

  return adminDb.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists) {
      return null;
    }

    const job = snapshot.data();

    if (!job || job.livemode !== livemode) {
      return null;
    }

    const now = Date.now();

    if (job.status === "processing") {
      const lockExpiresAt =
        job.lockExpiresAt?.toMillis?.() ?? 0;

      if (lockExpiresAt > now) {
        return null;
      }
    } else if (
      job.status !== "pending" &&
      job.status !== "retry"
    ) {
      return null;
    }

    const nextAttemptAt =
      job.nextAttemptAt?.toMillis?.() ?? 0;

    if (nextAttemptAt > now) {
      return null;
    }

    const attempts = job.attempts ?? 0;

    const firstAttemptAt =
      job.firstAttemptAt?.toMillis?.() ?? now;

    if (
      attempts >= MAX_ATTEMPTS ||
      now - firstAttemptAt >= RETRY_WINDOW_MS
    ) {
      transaction.update(ref, {
        status: "failed",
        lastError: "Automatic retry limit reached.",
        lockId: FieldValue.delete(),
        lockExpiresAt: FieldValue.delete(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return null;
    }

    if (
      job.type !== "purchase_confirmation" ||
      typeof job.email !== "string" ||
      typeof job.productTitle !== "string" ||
      typeof job.productId !== "string" ||
      typeof job.stripeSessionId !== "string" ||
      !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(
        job.stripeSessionId
      ) ||
      job.stripeSessionId.startsWith("cs_live_") !==
        livemode
    ) {
      transaction.update(ref, {
        status: "failed",
        lastError: "Invalid email queue document.",
        updatedAt: FieldValue.serverTimestamp(),
      });

      return null;
    }

    transaction.update(ref, {
      status: "processing",
      attempts: attempts + 1,
      lockId,
      lockExpiresAt: Timestamp.fromMillis(
        now + LOCK_DURATION_MS
      ),
      firstAttemptAt: Timestamp.fromMillis(
        firstAttemptAt
      ),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return {
      type: "purchase_confirmation",
      email: job.email,
      productId: job.productId,
      productTitle: job.productTitle,
      stripeSessionId: job.stripeSessionId,
      livemode: job.livemode,
      attempts: attempts + 1,
      lockId,
    };
  });
}

// ------------------
// VERIFY PURCHASE
// ------------------

async function isPurchaseValid(
  job: QueuedEmail
): Promise<boolean> {
  return adminDb.runTransaction(async (transaction) => {
    const orderRef = adminDb
      .collection("orders")
      .doc(job.stripeSessionId);

    const snapshot = await transaction.get(orderRef);

    if (!snapshot.exists) {
      return false;
    }

    const order = snapshot.data();

    if (
      !order ||
      order.status !== "paid" ||
      order.paymentVerified !== true ||
      order.stripeSessionId !== job.stripeSessionId ||
      order.productId !== job.productId ||
      order.email !== job.email ||
      order.livemode !== job.livemode ||
      typeof order.paymentIntentId !== "string" ||
      !/^pi_[a-zA-Z0-9]+$/.test(
        order.paymentIntentId
      )
    ) {
      return false;
    }

    const paymentRef = adminDb
      .collection("payment_states")
      .doc(order.paymentIntentId);

    const paymentSnapshot =
      await transaction.get(paymentRef);

    if (paymentSnapshot.exists) {
      const payment = paymentSnapshot.data();

      if (!payment || payment.accessBlocked !== false) {
        return false;
      }
    }

    return true;
  });
}

// ------------------
// UPDATE OWNED JOB
// ------------------

async function updateOwnedJob(
  ref: DocumentReference,
  lockId: string,
  updates: Record<string, unknown>
): Promise<boolean> {
  return adminDb.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const job = snapshot.data();

    if (
      !job ||
      job.status !== "processing" ||
      job.lockId !== lockId
    ) {
      return false;
    }

    transaction.update(ref, {
      ...updates,
      lockId: FieldValue.delete(),
      lockExpiresAt: FieldValue.delete(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return true;
  });
}

// ------------------
// PROCESS SINGLE EMAIL
// ------------------

async function processEmail(
  ref: DocumentReference,
  livemode: boolean
): Promise<ProcessingResult> {
  const job = await claimEmail(ref, livemode);

  if (!job) {
    return "skipped";
  }

  try {
    const validPurchase = await isPurchaseValid(job);

    if (!validPurchase) {
      await updateOwnedJob(ref, job.lockId, {
        status: "cancelled",
        lastError: "Purchase is no longer eligible.",
      });

      return "skipped";
    }

    const result = await sendPurchaseConfirmation({
      email: job.email,
      productTitle: job.productTitle,
      stripeSessionId: job.stripeSessionId,
    });

    const updated = await updateOwnedJob(
      ref,
      job.lockId,
      {
        status: "sent",
        resendMessageId: result.messageId,
        sentAt: FieldValue.serverTimestamp(),
        lastError: FieldValue.delete(),
        nextAttemptAt: FieldValue.delete(),
      }
    );

    return updated ? "sent" : "skipped";
  } catch {
    const exhausted = job.attempts >= MAX_ATTEMPTS;

    const retryDelay =
      Math.min(
        60 * 60 * 1000,
        60 * 1000 * Math.pow(2, job.attempts - 1)
      );

    const updated = await updateOwnedJob(
      ref,
      job.lockId,
      {
        status: exhausted ? "failed" : "retry",
        lastError: "Email processing failed.",
        nextAttemptAt: exhausted
          ? FieldValue.delete()
          : Timestamp.fromMillis(
              Date.now() + retryDelay
            ),
      }
    );

    if (!updated) {
      return "skipped";
    }

    return exhausted ? "failed" : "retry";
  }
}

// ------------------
// PROCESS EMAIL QUEUE
// ------------------

export async function processEmailQueue(
  livemode: boolean
) {
  const queue = adminDb.collection("email_queue");
  const now = Timestamp.now();

  const [pending, retry, interrupted] =
    await Promise.all([
      queue
        .where("livemode", "==", livemode)
        .where("status", "==", "pending")
        .limit(BATCH_SIZE)
        .get(),

      queue
        .where("livemode", "==", livemode)
        .where("status", "==", "retry")
        .where("nextAttemptAt", "<=", now)
        .orderBy("nextAttemptAt")
        .limit(BATCH_SIZE)
        .get(),

      queue
        .where("livemode", "==", livemode)
        .where("status", "==", "processing")
        .where("lockExpiresAt", "<=", now)
        .orderBy("lockExpiresAt")
        .limit(BATCH_SIZE)
        .get(),
    ]);

  const documents = [
    ...interrupted.docs,
    ...retry.docs,
    ...pending.docs,
  ].slice(0, BATCH_SIZE);

  const results = {
    examined: documents.length,
    sent: 0,
    retry: 0,
    failed: 0,
    skipped: 0,
    errors: 0,
  };

  for (const document of documents) {
    try {
      const result = await processEmail(
        document.ref,
        livemode
      );

      results[result]++;
    } catch {
      results.errors++;
    }
  }

  return results;
}