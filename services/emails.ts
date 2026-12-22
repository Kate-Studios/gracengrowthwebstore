// services/emails.ts
// Server-only transactional email service.

import "server-only";
import { getResend, EMAIL_FROM } from "@/lib/resend";

interface PurchaseConfirmation {
  email: string;
  productTitle: string;
  stripeSessionId: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendPurchaseConfirmation({
  email,
  productTitle,
  stripeSessionId,
}: PurchaseConfirmation) {
  const resend = getResend();
  const siteUrl = process.env.NEXT_PUBLIC_URL;

  if (!siteUrl) {
    throw new Error("NEXT_PUBLIC_URL is not configured.");
  }

  const downloadsUrl = new URL(
    "/dashboard/downloads",
    siteUrl
  ).toString();

  const safeTitle = escapeHtml(productTitle);
  const safeUrl = escapeHtml(downloadsUrl);

  const { data, error } = await resend.emails.send(
    {
      from: EMAIL_FROM,
      to: email,
      subject: "Thank you for your Grace N Growth purchase!",
      html: `
        <h1>Thank you for your purchase!</h1>

        <p>Thank you for supporting Grace N Growth.</p>

        <p>Your purchased resource:</p>

        <p><strong>${safeTitle}</strong></p>

        <p>
          Your resource is available in your account.
          Sign in or create an account using the same
          email address you used during checkout.
        </p>

        <p>
          <a href="${safeUrl}">
            Access My Downloads
          </a>
        </p>

        <p>
          Blessings,<br>
          The Grace N Growth Team
        </p>
      `,
      text: `
Thank you for supporting Grace N Growth!

Your purchased resource: ${productTitle}

Sign in or create an account using the same email
address you used during checkout.

Access your downloads:
${downloadsUrl}

Blessings,
The Grace N Growth Team
      `,
    },
    {
      idempotencyKey: `purchase-${stripeSessionId}`,
    }
  );

  if (error) {
    throw new Error(
      `Purchase email failed: ${error.message}`
    );
  }

  if (!data?.id) {
    throw new Error("Email delivery ID was not returned.");
  }

  return {
    messageId: data.id,
  };
}