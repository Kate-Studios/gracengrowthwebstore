// ============================================
// lib/beehiiv.ts
// Beehiiv — marketing and newsletter only
// Used for: subscriber capture, customer tagging
// Do NOT use for receipts or download links
// ============================================

const BEEHIIV_API_URL = "https://api.beehiiv.com/v2";

// Add a new subscriber to your newsletter
export async function addSubscriber(email: string) {
  const res = await fetch(
    `${BEEHIIV_API_URL}/publications/${process.env.BEEHIIV_PUBLICATION_ID}/subscriptions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.BEEHIIV_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        reactivate_existing: true,
        send_welcome_email: true,
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Beehiiv subscriber error: ${res.statusText}`);
  }

  return res.json();
}

// Tag a subscriber as a customer after purchase
export async function tagAsCustomer(email: string) {
  const res = await fetch(
    `${BEEHIIV_API_URL}/publications/${process.env.BEEHIIV_PUBLICATION_ID}/subscriptions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.BEEHIIV_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        reactivate_existing: true,
        custom_fields: [{ name: "customer", value: "true" }],
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Beehiiv tag error: ${res.statusText}`);
  }

  return res.json();
}