// ============================================
// app/(api)/webhook/route.ts
// Stripe webhook handler — most critical file
// This is the ONLY way orders get saved
// Frontend success page is never trusted alone
// Handles: deduplication, logging, order saving, emails
// ============================================

import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { saveOrder } from "@/utils/saveOrder";
import { isWebhookEventProcessed, logWebhookEvent } from "@/utils/logWebhookEvent";
import { tagAsCustomer } from "@/lib/beehiiv";
import { resend } from "@/lib/resend";
import { getProductById } from "@/data/products";

export const runtime = "nodejs";
export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json(
      { error: "Missing stripe signature" },
      { status: 400 }
    );
  }

  let event;

  // Step 1: Verify the webhook came from Stripe (not a fake request)
  try {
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

  // Step 2: Check for duplicate events (idempotency)
  // Stripe can send the same event more than once — this prevents double orders
  const alreadyProcessed = await isWebhookEventProcessed(event.id);
  if (alreadyProcessed) {
    console.log(`Webhook event ${event.id} already processed. Skipping.`);
    return NextResponse.json({ received: true });
  }

  // Step 3: Handle the event
  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;

      const email = session.customer_email;
      const productId = session.metadata?.productId;
      const stripeSessionId = session.id;
      const paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id ?? "";
      const amountPaid = session.amount_total ?? 0;

      if (!email || !productId) {
        console.error("Missing email or productId in session", session.id);
        return NextResponse.json(
          { error: "Missing required session data" },
          { status: 400 }
        );
      }

      // Step 4: Save order to Firestore
      await saveOrder({
        email,
        productId,
        stripeSessionId,
        paymentIntentId,
        amountPaid,
      });

      // Step 5: Tag as customer in Beehiiv (marketing)
      try {
        await tagAsCustomer(email);
      } catch (err) {
        // Don't fail the webhook if Beehiiv fails
        console.error("Beehiiv tagging failed:", err);
      }

      // Step 6: Send receipt + download email via Resend
      const product = getProductById(productId);
      try {
        await resend.emails.send({
          from: "Your Store <noreply@yourdomain.com>",
          to: email,
          subject: `Your purchase: ${product?.title ?? "Digital Product"}`,
          html: `
            <h2>Thank you for your purchase!</h2>
            <p>You purchased: <strong>${product?.title}</strong></p>
            <p>To access your download, visit your dashboard or click below:</p>
            <a href="${process.env.NEXT_PUBLIC_URL}/dashboard/downloads"
               style="background:#000;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;margin-top:16px;">
              Access Your Download
            </a>
            <p style="margin-top:24px;color:#666;font-size:14px;">
              If you purchased as a guest, use the email address you checked out with
              to access your file.
            </p>
          `,
        });
      } catch (err) {
        // Don't fail the webhook if email fails
        console.error("Resend email failed:", err);
      }
    }

    // Handle refunds — revoke access
    if (event.type === "charge.refunded") {
      const charge = event.data.object;
      const paymentIntentId = charge.payment_intent as string;

      if (paymentIntentId) {
        const snapshot = await (await import("@/lib/firebase-admin"))
          .adminDb
          .collection("orders")
          .where("paymentIntentId", "==", paymentIntentId)
          .limit(1)
          .get();

        if (!snapshot.empty) {
          await snapshot.docs[0].ref.update({ status: "refunded" });
        }
      }
    }

    // Step 7: Log the event as processed
    await logWebhookEvent(event.id, event.type);
  } catch (err) {
    console.error("Webhook processing error:", err);
    // Return 500 so Stripe retries the webhook automatically
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}