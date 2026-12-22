// app/api/cron/email-queue/route.ts

import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { processEmailQueue } from "@/services/emailQueue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;

  if (!secret || secret.length < 32) {
    return false;
  }

  const authorization =
    request.headers.get("authorization") ?? "";

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(authorization);

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;

  if (
    !stripeKey ||
    (!stripeKey.startsWith("sk_live_") &&
      !stripeKey.startsWith("sk_test_"))
  ) {
    return NextResponse.json(
      { error: "Invalid server configuration." },
      { status: 503 }
    );
  }

  const livemode = stripeKey.startsWith("sk_live_");

  try {
    const results = await processEmailQueue(livemode);

    return NextResponse.json(
      {
        success: results.errors === 0,
        ...results,
      },
      {
        status: results.errors > 0 ? 500 : 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Email queue processing failed:", error);

    return NextResponse.json(
      { error: "Email queue processing failed." },
      { status: 500 }
    );
  }
}