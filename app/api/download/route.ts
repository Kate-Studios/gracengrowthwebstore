// ============================================
// app/api/download/route.ts
// Authenticated download gatekeeper
// Verifies identity and purchase ownership
// Rate limits requests and logs access attempts
// ============================================

import "server-only";

import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { verifyOrder } from "@/utils/verifyOrder";
import { generateDownloadUrl } from "@/utils/generateDownloadUrl";
import { logDownload } from "@/utils/logDownload";
import { downloadRatelimit } from "@/lib/upstash";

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

async function safeLogDownload(
  email: string,
  productId: string,
  ipAddress: string,
  success: boolean
) {
  try {
    await logDownload({
      email,
      productId,
      ipAddress,
      success,
    });
  } catch {
    console.error("Download audit logging failed.");
  }
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  let email = "unknown";
  let productId = "unknown";

  try {
    // Step 1: Authenticate the customer.
    const user = await requireAuth(req);

    email = user.email;

    // Step 2: Rate limit using the verified Firebase UID.
    const rateLimit = await downloadRatelimit.limit(user.uid);

    if (!rateLimit.success) {
      await safeLogDownload(email, productId, ip, false);

      const retryAfter = Math.max(
        1,
        Math.ceil((rateLimit.reset - Date.now()) / 1000)
      );

      return NextResponse.json(
        {
          error: "Too many download attempts. Please try again later.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
            "Cache-Control": "no-store, private",
          },
        }
      );
    }

    // Step 3: Safely parse the request.
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      await safeLogDownload(email, productId, ip, false);

      return jsonResponse(
        { error: "Invalid request body." },
        400
      );
    }

    // Step 4: Validate the product ID.
    if (
      !body ||
      typeof body !== "object" ||
      !("productId" in body) ||
      typeof body.productId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(body.productId)
    ) {
      await safeLogDownload(email, productId, ip, false);

      return jsonResponse(
        { error: "A valid product ID is required." },
        400
      );
    }

    productId = body.productId;

    // Step 5: Verify purchase ownership using
    // the authenticated customer's verified email.
    const hasAccess = await verifyOrder(
      user.email,
      productId
    );

    if (!hasAccess) {
      await safeLogDownload(email, productId, ip, false);

      return jsonResponse(
        { error: "Access denied. No valid purchase found." },
        403
      );
    }

    // Step 6: Generate a temporary signed URL.
    const { url, expiresAt } =
      await generateDownloadUrl(productId);

    // Step 7: Record successful authorization.
    await safeLogDownload(email, productId, ip, true);

    return jsonResponse({
      url,
      expiresAt,
    });
  } catch (error) {
    await safeLogDownload(email, productId, ip, false);

    if (error instanceof AuthError) {
      return jsonResponse(
        { error: error.message },
        error.status
      );
    }

    console.error("Download authorization failed.");

    return jsonResponse(
      { error: "Unable to process your download request." },
      500
    );
  }
}