// app/(api)/webhook/route.ts
// Stripe calls this URL after every successful payment.
// This is the ONLY place we trust that a payment happened.
// The frontend success page alone is never enough.
//
// IMPORTANT: This route must export a config to disable body parsing.
// Stripe sends a raw body that we use to verify the webhook signature.
// If Next.js parses the body first, signature verification fails.

import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { headers } from "next/headers";
import { saveOrder } from "@/utils/saveOrder";
import { tagBuyerInBeehiiv } from "@/utils/tagBuyerInBeehiiv";

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: Request) {
  const body = await req.text(); // raw body — DO NOT use req.json() here
  const sig = headers().get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event;

  try {
    // This verifies the request actually came from Stripe
    // If someone fakes a webhook, this throws an error
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json(
      { error: "Webhook signature invalid" },
      { status: 400 }
    );
  }

  // Handle the confirmed payment event
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;

    const email = session.customer_email;
    const productId = session.metadata?.productId;

    if (!email || !productId) {
      console.error("Missing email or productId in session:", session.id);
      return NextResponse.json({ error: "Missing data" }, { status: 400 });
    }

    try {
      // Save the order — idempotent, safe if Stripe retries
      await saveOrder({
        email,
        productId,
        sessionId: session.id,
      });

      // Tag the buyer in Beehiiv as a customer
      await tagBuyerInBeehiiv(email);
    } catch (err) {
      console.error("Failed to process order:", err);
      // Return 500 so Stripe retries the webhook automatically
      return NextResponse.json(
        { error: "Order processing failed" },
        { status: 500 }
      );
    }
  }

  // Handle refunds — revoke download access
  if (event.type === "charge.refunded") {
    const charge = event.data.object;
    const sessionId = charge.payment_intent as string;

    try {
      // Find the order by Stripe session and mark it refunded
      const snapshot = await (await import("@/lib/firebase-admin")).adminDb
        .collection("orders")
        .where("stripeSessionId", "==", sessionId)
        .limit(1)
        .get();

      if (!snapshot.empty) {
        await snapshot.docs[0].ref.update({ status: "refunded" });
        console.log("Access revoked for refunded order:", sessionId);
      }
    } catch (err) {
      console.error("Failed to process refund:", err);
    }
  }

  return NextResponse.json({ received: true });
}