// app/(api)/beehiiv/route.ts
// Adds an email to your Beehiiv newsletter list.
// Called when someone signs up via the homepage lead magnet.
// Separate from the buyer tagging — this is for general subscribers.

import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email required" }, { status: 400 });
    }

    const res = await fetch(
      `https://api.beehiiv.com/v2/publications/${process.env.BEEHIIV_PUBLICATION_ID}/subscriptions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.BEEHIIV_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          reactivate_existing: true, // re-subscribes if they previously unsubscribed
          send_welcome_email: true,
        }),
      }
    );

    if (!res.ok) {
      throw new Error("Beehiiv API error");
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Beehiiv error:", error);
    return NextResponse.json(
      { error: "Failed to subscribe" },
      { status: 500 }
    );
  }
}