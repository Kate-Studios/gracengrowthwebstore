// utils/generateDownloadUrl.ts
// Generates a SIGNED, time-limited download URL from Firebase Storage.
// This is the production-safe version — uses Firebase Admin SDK.
//
// Why not use getDownloadURL() from the client SDK?
// Because those URLs are permanent and public if someone extracts your Firebase config.
// Signed URLs expire after 15 minutes and can only be generated server-side.

import { adminStorage } from "@/lib/firebase-admin";
import { products } from "@/data/products";

export async function generateDownloadUrl(productId: string): Promise<string> {
  const product = products.find((p) => p.id === productId);

  if (!product) {
    throw new Error(`Product not found: ${productId}`);
  }

  // Get a reference to the file in Firebase Storage
  const bucket = adminStorage.bucket();
  const file = bucket.file(product.filePath);

  // Generate a signed URL that expires in 15 minutes
  const [url] = await file.getSignedUrl({
    action: "read",
    expires: Date.now() + 15 * 60 * 1000, // 15 minutes from now
  });

  return url;
}