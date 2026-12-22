// ============================================
// app/(api)/download/route.ts
// Secure download gatekeeper
// Verifies purchase → logs attempt → returns signed URL
// Every access attempt is logged
// Rate limited to prevent abuse
// ============================================

import { NextResponse } from "next/server";
import { verifyOrder } from "@/utils/verifyOrder";
import { generateDownloadUrl } from "@/utils/generateDownloadUrl";
import { logDownload } from "@/utils/logDownload";
import { downloadRatelimit } from "@/lib/upstash";
import { headers } from "next/headers";

export async function POST(req: Request) {
  const headersList = await headers();
  const ip =
    headersList.get("x-forwarded-for") ??
    headersList.get("x-real-ip") ??
    "unknown";

  try {
    const { email, productId } = await req.json();

    if (!email || !productId) {
      return NextResponse.json(
        { error: "Email and product ID are required" },
        { status: 400 }
      );
    }

    // Step 1: Rate limit by email to prevent abuse
    const { success } = await downloadRatelimit.limit(email);

    if (!success) {
      await logDownload({ email, productId, ipAddress: ip, success: false });
      return NextResponse.json(
        { error: "Too many download attempts. Please try again later." },
        { status: 429 }
      );
    }

    // Step 2: Verify the user has a paid order
    const hasAccess = await verifyOrder(email, productId);

    if (!hasAccess) {
      await logDownload({ email, productId, ipAddress: ip, success: false });
      return NextResponse.json(
        { error: "Access denied. No valid purchase found." },
        { status: 403 }
      );
    }

    // Step 3: Generate a signed, time-limited URL (15 min expiry)
    const { url, expiresAt } = await generateDownloadUrl(productId);

    // Step 4: Log the successful download
    await logDownload({ email, productId, ipAddress: ip, success: true });

    return NextResponse.json({ url, expiresAt });
  } catch (error) {
    console.error("Download error:", error);
    await logDownload({
      email: "unknown",
      productId: "unknown",
      ipAddress: ip,
      success: false,
    });
    return NextResponse.json(
      { error: "Failed to generate download link" },
      { status: 500 }
    );
  }
}