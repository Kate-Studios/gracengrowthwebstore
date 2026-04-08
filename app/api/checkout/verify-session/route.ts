// app/(api)/verify-session/route.ts
// Verifies a Stripe Checkout session and confirms the order exists in Firebase.
//
// Called by the success page after redirect from Stripe.
//
// Returns:
//   200 — session verified, order found in Firebase → { productId, productTitle, email, amountPaid }
//   202 — payment confirmed by Stripe but webhook hasn't saved order yet → client should retry
//   400 — missing or invalid session
//   500 — server error
//
// Why two steps (Stripe + Firebase)?
//   Stripe confirms money moved. Firebase confirms our webhook fired
//   and the order was actually saved. Both must pass before we serve
//   any download URL.

import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { adminDb } from "@/lib/firebase-admin";
import { products } from "@/data/products";

export async function POST(req: Request) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId || typeof sessionId !== "string") {
      return NextResponse.json(
        { error: "Missing session ID." },
        { status: 400 }
      );
    }

    // ── Step 1: Verify payment with Stripe directly ──────────────────────────
    // This is the real trust check. We call Stripe's API so we know
    // this session_id is real and the payment actually completed.
    let session;
    try {
      session = await stripe.checkout.sessions.retrieve(sessionId);
    } catch {
      return NextResponse.json(
        { error: "Invalid session ID." },
        { status: 400 }
      );
    }

    if (session.payment_status !== "paid") {
      return NextResponse.json(
        { error: "Payment not completed." },
        { status: 400 }
      );
    }

    const email = session.customer_email;
    const productId = session.metadata?.productId;

    if (!email || !productId) {
      return NextResponse.json(
        { error: "Incomplete session data." },
        { status: 400 }
      );
    }

    // ── Step 2: Check Firebase for saved order ───────────────────────────────
    // The webhook saves the order asynchronously. If we check too fast
    // after redirect, the order might not be in Firebase yet.
    // Return 202 so the client knows to retry.
    const orderSnapshot = await adminDb
      .collection("orders")
      .where("stripeSessionId", "==", sessionId)
      .where("status", "==", "paid")
      .limit(1)
      .get();

    if (orderSnapshot.empty) {
      // Payment confirmed by Stripe but order not yet in Firebase.
      // Webhook is still in flight — tell client to retry.
      return NextResponse.json(
        { message: "Order processing — please wait." },
        { status: 202 }
      );
    }

    // ── Step 3: Return product info to the success page ──────────────────────
    const product = products.find((p) => p.id === productId);

    return NextResponse.json({
      productId,
      productTitle: product?.title ?? productId,
      productSubtitle: product?.subtitle ?? null,
      email,
      amountPaid: session.amount_total ?? 0,
    });

  } catch (error) {
    console.error("verify-session error:", error);
    return NextResponse.json(
      { error: "Server error. Please try again." },
      { status: 500 }
    );
  }
}