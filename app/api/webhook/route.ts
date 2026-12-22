// ============================================
// app/api/webhook/route.ts
// Verified Stripe payment processing
// Atomic order creation and event deduplication
// Refund and dispute protection
// ============================================

import "server-only";

import Stripe from "stripe";
import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";

import { stripe } from "@/lib/stripe";
import { adminDb } from "@/lib/firebase-admin";
import { normalizeEmail } from "@/services/payments";
import { createVerifiedOrder } from "@/utils/saveOrder";

import {
  hasProcessedWebhookEvent,
  recordProcessedWebhookEvent,
} from "@/utils/logWebhookEvent";

import {
  blockPaymentAccess,
} from "@/utils/paymentState";

export const runtime = "nodejs";

// ------------------
// WEBHOOK HANDLER
// ------------------

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error("Stripe webhook secret is missing.");

    return NextResponse.json(
      { error: "Webhook configuration error." },
      { status: 500 }
    );
  }

  if (!signature) {
    return NextResponse.json(
      { error: "Missing Stripe signature." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  // ------------------
  // VERIFY SIGNATURE
  // ------------------

  try {
    const body = await req.text();

    event = stripe.webhooks.constructEvent(
      body,
      signature,
      webhookSecret
    );
  } catch {
    console.error("Stripe signature verification failed.");

    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  // ------------------
  // ENVIRONMENT PROTECTION
  // ------------------

  const expectedMode = process.env.STRIPE_EXPECTED_MODE;

  if (
    expectedMode !== "test" &&
    expectedMode !== "live"
  ) {
    console.error("Stripe expected mode is not configured.");

    return NextResponse.json(
      { error: "Payment configuration error." },
      { status: 500 }
    );
  }

  if (event.livemode !== (expectedMode === "live")) {
    console.error("Stripe environment mismatch.");

    return NextResponse.json(
      { error: "Payment environment mismatch." },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await processCheckout(event, event.data.object);
        break;

      case "charge.refunded": {
        const charge = event.data.object;

        const paymentIntentId =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;

        if (paymentIntentId && charge.amount_refunded > 0) {
          await processBlockedPayment(
            event,
            paymentIntentId,
            "refunded"
          );
        }

        break;
      }

      case "charge.dispute.created": {
        const dispute = event.data.object;

        let paymentIntentId =
          typeof dispute.payment_intent === "string"
            ? dispute.payment_intent
            : dispute.payment_intent?.id;

        if (!paymentIntentId) {
          const chargeId =
            typeof dispute.charge === "string"
              ? dispute.charge
              : dispute.charge.id;

          const charge = await stripe.charges.retrieve(
            chargeId
          );

          paymentIntentId =
            typeof charge.payment_intent === "string"
              ? charge.payment_intent
              : charge.payment_intent?.id;
        }

        if (!paymentIntentId) {
          throw new Error("Missing disputed payment ID.");
        }

        await processBlockedPayment(
          event,
          paymentIntentId,
          "disputed"
        );

        break;
      }

      default:
        // Ignore unsupported events.
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(
      "Stripe webhook processing failed:",
      event.id,
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    // Stripe will retry failed webhook deliveries.
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}

// ------------------
// PROCESS VERIFIED CHECKOUT
// ------------------

async function processCheckout(
  event: Stripe.Event,
  session: Stripe.Checkout.Session
): Promise<void> {
  // Never grant access for unpaid sessions.
  if (session.payment_status !== "paid") {
    return;
  }

  if (
    session.mode !== "payment" ||
    session.status !== "complete" ||
    session.livemode !== event.livemode
  ) {
    throw new Error("Invalid checkout session.");
  }

  const rawEmail =
    session.customer_details?.email ??
    session.customer_email;

  const productId = session.metadata?.productId;

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;

  const amountPaid = session.amount_total;
  const currency = session.currency;

  if (
    !rawEmail ||
    !productId ||
    !paymentIntentId ||
    amountPaid === null ||
    !currency
  ) {
    throw new Error("Missing required payment information.");
  }

  const email = normalizeEmail(rawEmail);

  // Confirm the underlying payment with Stripe.
  const paymentIntent =
    await stripe.paymentIntents.retrieve(
      paymentIntentId,
      { expand: ["latest_charge"] }
    );

  if (
    paymentIntent.status !== "succeeded" ||
    paymentIntent.amount_received !== amountPaid ||
    paymentIntent.currency !== currency ||
    paymentIntent.livemode !== event.livemode
  ) {
    throw new Error("Payment verification failed.");
  }

  const charge = paymentIntent.latest_charge;

  if (!charge || typeof charge === "string") {
    throw new Error("Unable to verify payment charge.");
  }

  // ------------------
  // ATOMIC TRANSACTION
  // ------------------

  await adminDb.runTransaction(async (transaction) => {
    const alreadyProcessed =
      await hasProcessedWebhookEvent(
        transaction,
        event.id
      );

    if (alreadyProcessed) {
      return;
    }

    const checkoutRef = adminDb
      .collection("checkout_sessions")
      .doc(session.id);

    const checkoutSnapshot =
      await transaction.get(checkoutRef);

    if (!checkoutSnapshot.exists) {
      throw new Error("Trusted checkout record not found.");
    }

    const checkout = checkoutSnapshot.data();

    if (
      !checkout ||
      checkout.stripeSessionId !== session.id ||
      checkout.productId !== productId ||
      checkout.productType !== "digital" ||
      checkout.email !== email ||
      checkout.expectedAmount !== amountPaid ||
      checkout.currency !== currency ||
      checkout.livemode !== event.livemode ||
      (checkout.userId ?? null) !==
        (session.client_reference_id ?? null)
    ) {
      throw new Error("Checkout verification mismatch.");
    }

    // Block refunded or disputed payments before
    // attempting to create an order.
    if (
      charge.refunded ||
      charge.amount_refunded > 0 ||
      charge.disputed
    ) {
      const reason =
        charge.refunded || charge.amount_refunded > 0
          ? "refunded"
          : "disputed";

      await blockPaymentAccess(transaction, {
        paymentIntentId,
        reason,
        eventId: event.id,
        livemode: event.livemode,
      });

      transaction.update(checkoutRef, {
        status: "blocked",
        updatedAt: FieldValue.serverTimestamp(),
      });

      recordProcessedWebhookEvent(transaction, {
        eventId: event.id,
        type: event.type,
        livemode: event.livemode,
        stripeCreatedAt: event.created,
      });

      return;
    }

    const created = await createVerifiedOrder(
      transaction,
      {
        email,
        productId,
        stripeSessionId: session.id,
        paymentIntentId,
        amountPaid,
        currency,
        livemode: event.livemode,
        userId: checkout.userId ?? null,
      }
    );

    if (created) {
      transaction.update(checkoutRef, {
        status: "paid",
        paymentIntentId,
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Queue the purchase notification.
      // Email delivery will be handled separately.
      const emailRef = adminDb
        .collection("email_queue")
        .doc(`purchase_${session.id}`);

      transaction.create(emailRef, {
        type: "purchase_confirmation",
        email,
        productId,
        productTitle: checkout.productTitle,
        stripeSessionId: session.id,
        livemode: event.livemode,
        status: "pending",
        attempts: 0,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    recordProcessedWebhookEvent(transaction, {
      eventId: event.id,
      type: event.type,
      livemode: event.livemode,
      stripeCreatedAt: event.created,
    });
  });
}

// ------------------
// PROCESS REFUNDS AND DISPUTES
// ------------------

async function processBlockedPayment(
  event: Stripe.Event,
  paymentIntentId: string,
  reason: "refunded" | "disputed"
): Promise<void> {
  await adminDb.runTransaction(async (transaction) => {
    const alreadyProcessed =
      await hasProcessedWebhookEvent(
        transaction,
        event.id
      );

    if (alreadyProcessed) {
      return;
    }

    await blockPaymentAccess(transaction, {
      paymentIntentId,
      reason,
      eventId: event.id,
      livemode: event.livemode,
    });

    recordProcessedWebhookEvent(transaction, {
      eventId: event.id,
      type: event.type,
      livemode: event.livemode,
      stripeCreatedAt: event.created,
    });
  });
}