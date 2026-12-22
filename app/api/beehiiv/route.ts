// ============================================
// app/(api)/beehiiv/route.ts
// Newsletter signup endpoint
// Called from homepage email capture form
// Adds subscriber to Beehiiv newsletter
// ============================================

import { NextResponse } from "next/server";
import { addSubscriber } from "@/lib/beehiiv";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    await addSubscriber(email);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Beehiiv signup error:", error);
    return NextResponse.json(
      { error: "Failed to subscribe. Please try again." },
      { status: 500 }
    );
  }
}