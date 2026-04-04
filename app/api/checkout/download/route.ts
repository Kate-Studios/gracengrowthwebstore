// app/(api)/download/route.ts
// The gatekeeper. Before ANY download URL is issued:
// 1. Verify the user actually paid for this product
// 2. Only then generate a signed, time-limited URL
//
// This runs on the server. The frontend never touches Firebase directly
// for downloads — it always goes through this route.

import { NextResponse } from "next/server";
import { verifyOrder } from "@/utils/verifyOrder";
import { generateDownloadUrl } from "@/utils/generateDownloadUrl";

export async function POST(req: Request) {
  try {
    const { email, productId } = await req.json();

    if (!email || !productId) {
      return NextResponse.json(
        { error: "Email and product ID are required" },
        { status: 400 }
      );
    }

    // Step 1: Check that a paid order exists for this email + product
    const hasPurchased = await verifyOrder(email, productId);

    if (!hasPurchased) {
      return NextResponse.json(
        { error: "Access denied — no valid purchase found" },
        { status: 403 }
      );
    }

    // Step 2: Generate a signed URL that expires in 15 minutes
    const url = await generateDownloadUrl(productId);

    return NextResponse.json({ url });
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json(
      { error: "Could not generate download link" },
      { status: 500 }
    );
  }
}