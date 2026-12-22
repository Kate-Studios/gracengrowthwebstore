// ============================================
// utils/generateDownloadUrl.ts
// Generates a signed, time-limited download URL
// Uses Firebase ADMIN SDK (server-side only)
// URLs expire after 15 minutes
// No public file URLs — ever
// ============================================

import { adminStorage } from "@/lib/firebase-admin";
import { getProductById } from "@/data/products";

export async function generateDownloadUrl(productId: string): Promise<{
  url: string;
  expiresAt: string;
}> {
  const product = getProductById(productId);

  if (!product || !product.filePath) {
    throw new Error("Product not found or has no file");
  }

  const bucket = adminStorage.bucket();
  const file = bucket.file(product.filePath);

  // URL expires in 15 minutes
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  const [url] = await file.getSignedUrl({
    action: "read",
    expires: expiresAt,
  });

  return {
    url,
    expiresAt: expiresAt.toISOString(),
  };
}