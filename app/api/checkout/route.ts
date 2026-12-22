// ============================================
// app/(api)/checkout/route.ts
// Creates a Stripe Checkout session
// Frontend sends productId + email here
// Returns a Stripe-hosted checkout URL
// ============================================

import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { getProductById } from "@/data/products";
import { checkoutRatelimit } from "@/lib/upstash";
import { headers } from "next/headers";

export async function POST(req: Request) {
  try {
    // Rate limiting — uses IP address as identifier
    const headersList = await headers();
    const ip =
      headersList.get("x-forwarded-for") ??
      headersList.get("x-real-ip") ??
      "unknown";

    const { success } = await checkoutRatelimit.limit(ip);

    if (!success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const { productId, email } = await req.json();

    // Validate inputs
    if (!productId || !email) {
      return NextResponse.json(
        { error: "Product ID and email are required" },
        { status: 400 }
      );
    }

    // Validate product exists and is active
    const product = getProductById(productId);
    if (!product) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    // Create Stripe Checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: product.title,
              description: product.description,
              ...(product.image && { images: [product.image] }),
            },
            unit_amount: product.price,
          },
          quantity: 1,
        },
      ],
      // Pass productId through so webhook knows what was purchased
      metadata: {
        productId: product.id,
      },
      success_url: `${process.env.NEXT_PUBLIC_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_URL}/products/${product.slug}`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}