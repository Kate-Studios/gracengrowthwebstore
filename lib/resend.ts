// ============================================
// lib/resend.ts
// Resend — transactional email only
// Used for: receipts, download links, account emails
// Do NOT use for marketing — that's Beehiiv's job
// ============================================

import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY!);