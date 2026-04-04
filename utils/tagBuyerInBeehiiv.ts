// utils/tagBuyerInBeehiiv.ts
// Tags a buyer as "customer" in Beehiiv after a confirmed purchase.
// This lets you segment your email list: subscribers vs buyers.
// Called from the webhook route — never from the frontend.

export async function tagBuyerInBeehiiv(email: string): Promise<void> {
  try {
    await fetch(
      `https://api.beehiiv.com/v2/publications/${process.env.BEEHIIV_PUBLICATION_ID}/subscriptions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.BEEHIIV_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          reactivate_existing: true,
          tags: ["customer"], // segment buyers separately from free subscribers
          send_welcome_email: false, // they already got a Stripe receipt
        }),
      }
    );
  } catch (err) {
    // Don't let a Beehiiv failure break the order flow
    // The order is already saved — this is best-effort
    console.error("Beehiiv tagging failed (non-critical):", err);
  }
}