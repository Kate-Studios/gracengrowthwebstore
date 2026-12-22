// ============================================
// app/api/checkout/route.ts
// Secure Stripe Checkout session creation
// Supports verified accounts and guest checkout
// Stores original checkout terms in Firestore
// ============================================

import "server-only";

import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { requireAuth, AuthError } from "@/lib/auth";
import { getProductById } from "@/data/products";
import { checkoutRatelimit } from "@/lib/upstash";
import {
  normalizeEmail,
  saveCheckoutRecord,
} from "@/services/payments";

export const runtime = "nodejs";

function jsonResponse(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
    },
  });
}

export async function POST(req: Request) {
  try {
    // ------------------
    // RATE LIMITING
    // ------------------

    const ip =
      req.headers
        .get("x-forwarded-for")
        ?.split(",")[0]
        ?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    const rateLimit = await checkoutRatelimit.limit(ip);

    if (!rateLimit.success) {
      return jsonResponse(
        {
          error:
            "Too many checkout attempts. Please try again later.",
        },
        429
      );
    }

    // ------------------
    // VALIDATE REQUEST
    // ------------------

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return jsonResponse(
        { error: "Invalid request body." },
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      !("productId" in body) ||
      typeof body.productId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(body.productId)
    ) {
      return jsonResponse(
        { error: "A valid product ID is required." },
        400
      );
    }

    const productId = body.productId;

    // ------------------
    // CUSTOMER IDENTITY
    // ------------------

    let email: string;
    let userId: string | null = null;

    if (req.headers.has("authorization")) {
      // Registered customer
      const user = await requireAuth(req);

      email = user.email;
      userId = user.uid;
    } else {
      // Guest customer
      if (
        !("email" in body) ||
        typeof body.email !== "string"
      ) {
        return jsonResponse(
          { error: "A valid email address is required." },
          400
        );
      }

      email = normalizeEmail(body.email);
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return jsonResponse(
        { error: "A valid email address is required." },
        400
      );
    }

    // ------------------
    // PRODUCT VALIDATION
    // ------------------

    const product = getProductById(productId);

    if (
      !product ||
      product.status !== "active" ||
      !product.active
    ) {
      return jsonResponse(
        { error: "Product is not available." },
        404
      );
    }

    // Physical checkout will be enabled
    // after shipping and fulfillment are built.

    if (product.type !== "digital") {
      return jsonResponse(
        { error: "This product is not available for checkout." },
        400
      );
    }

    if (
      !Number.isSafeInteger(product.price) ||
      product.price <= 0 ||
      !product.filePath
    ) {
      console.error("Invalid product configuration.");

      return jsonResponse(
        { error: "Product is temporarily unavailable." },
        500
      );
    }

    // ------------------
    // APPLICATION URL
    // ------------------

    const configuredUrl = process.env.NEXT_PUBLIC_URL;

    if (!configuredUrl) {
      throw new Error("Application URL is not configured.");
    }

    const appUrl = new URL(configuredUrl);

    const isLocal =
      appUrl.hostname === "localhost" ||
      appUrl.hostname === "127.0.0.1";

    if (
      appUrl.protocol !== "https:" &&
      !(isLocal && appUrl.protocol === "http:")
    ) {
      throw new Error("Invalid application URL.");
    }

    const baseUrl = appUrl.origin;

    // ------------------
    // CREATE STRIPE SESSION
    // ------------------

    const session = await stripe.checkout.sessions.create({
      mode: "payment",

      payment_method_types: ["card"],

      customer_email: email,

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: product.title,
              description: product.description,
            },
            unit_amount: product.price,
          },
          quantity: 1,
        },
      ],

      metadata: {
        productId: product.id,
        productType: product.type,
        expectedAmount: String(product.price),
        currency: "usd",
        ...(userId ? { userId } : {}),
      },

      ...(userId
        ? { client_reference_id: userId }
        : {}),

      success_url:
        `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url:
        `${baseUrl}/products/${encodeURIComponent(product.slug)}`,
    });

    // ------------------
    // SAVE TRUSTED CHECKOUT RECORD
    // ------------------

    try {
      if (!session.url) {
        throw new Error("Stripe checkout URL is missing.");
      }

      await saveCheckoutRecord({
        stripeSessionId: session.id,
        productId: product.id,
        productTitle: product.title,
        productType: product.type,
        email,
        userId,
        expectedAmount: product.price,
        currency: "usd",
        livemode: session.livemode,
      });
    } catch (error) {
      // Do not return a checkout URL if the trusted
      // purchase record could not be saved.

      try {
        await stripe.checkout.sessions.expire(session.id);
      } catch {
        console.error(
          "Unable to expire incomplete checkout session."
        );
      }

      throw error;
    }

    // ------------------
    // RETURN CHECKOUT URL
    // ------------------

    return jsonResponse({
      url: session.url,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonResponse(
        { error: error.message },
        error.status
      );
    }

    console.error("Checkout session creation failed.");

    return jsonResponse(
      { error: "Unable to create checkout session." },
      500
    );
  }
}