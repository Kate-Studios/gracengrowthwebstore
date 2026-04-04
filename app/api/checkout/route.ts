// app/(api)/checkout/route.ts
// Creates a Stripe Checkout session when the user clicks "Buy".
// The frontend receives a URL and redirects the user to Stripe's hosted page.
// We NEVER handle card details ourselves — Stripe does that.

import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { products } from "@/data/products";

export async function POST(req: Request) {
  try {
    const { productId, email } = await req.json();

    // Validate the product exists and is active
    const product = products.find(
      (p) => p.id === productId && p.status === "active"
    );

    if (!product) {
      return NextResponse.json(
        { error: "Product not found or unavailable" },
        { status: 400 }
      );
    }

    // Create the Stripe Checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: email || undefined, // pre-fill email if provided
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: product.title,
              description: product.description,
            },
            unit_amount: product.price, // in cents
          },
          quantity: 1,
        },
      ],
      // After payment, Stripe redirects here
      // {CHECKOUT_SESSION_ID} is automatically replaced by Stripe
      success_url: `${process.env.NEXT_PUBLIC_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_URL}/products/${product.slug}`,

      // metadata travels with the session through the webhook
      // This is how the webhook knows which product was purchased
      metadata: {
        productId: product.id,
      },

      // Allow customers to enter their email if not pre-filled
      billing_address_collection: "auto",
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