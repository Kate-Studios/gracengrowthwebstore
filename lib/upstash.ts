// ============================================
// lib/upstash.ts
// Upstash Redis — rate limiting
// Protects /api/download and /api/checkout
// from abuse and excessive requests
// ============================================

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

// Download rate limiter
// Max 10 download attempts per hour per identifier (email or IP)
export const downloadRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "1 h"),
  analytics: true,
  prefix: "ratelimit:download",
});

// Checkout rate limiter
// Max 20 checkout attempts per hour per IP
export const checkoutRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "1 h"),
  analytics: true,
  prefix: "ratelimit:checkout",
});