// ============================================
// lib/stripe.ts
// Server-side Stripe configuration
// Enforces test/live environment separation
// Never import into client components
// ============================================

import "server-only";

import Stripe from "stripe";

// ------------------
// ENVIRONMENT VALIDATION
// ------------------

const secretKey = process.env.STRIPE_SECRET_KEY;
const expectedMode = process.env.STRIPE_EXPECTED_MODE;

if (!secretKey) {
  throw new Error(
    "Missing STRIPE_SECRET_KEY environment variable."
  );
}

if (
  expectedMode !== "test" &&
  expectedMode !== "live"
) {
  throw new Error(
    "STRIPE_EXPECTED_MODE must be test or live."
  );
}

// ------------------
// VALIDATE KEY TYPE
// ------------------

const isTestKey =
  secretKey.startsWith("sk_test_") ||
  secretKey.startsWith("rk_test_");

const isLiveKey =
  secretKey.startsWith("sk_live_") ||
  secretKey.startsWith("rk_live_");

if (!isTestKey && !isLiveKey) {
  throw new Error(
    "Invalid Stripe server key type."
  );
}

// ------------------
// PREVENT MODE MISMATCH
// ------------------

if (expectedMode === "test" && !isTestKey) {
  throw new Error(
    "Stripe test mode requires a test-mode key."
  );
}

if (expectedMode === "live" && !isLiveKey) {
  throw new Error(
    "Stripe live mode requires a live-mode key."
  );
}

// Prevent live payments in Vercel preview deployments.
if (
  process.env.VERCEL_ENV === "preview" &&
  expectedMode === "live"
) {
  throw new Error(
    "Live Stripe payments are prohibited in preview deployments."
  );
}

// ------------------
// EXPORT PAYMENT MODE
// ------------------

export const stripeMode = expectedMode;

export const stripeLiveMode =
  expectedMode === "live";

// ------------------
// INITIALIZE STRIPE
// ------------------

export const stripe = new Stripe(secretKey, {
  apiVersion: "2026-03-25.dahlia",
  typescript: true,
  maxNetworkRetries: 2,
  timeout: 30000,
});