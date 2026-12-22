// ============================================
// utils/logDownload.ts
// Logs every download attempt to Firestore
// Used for auditing, abuse detection, and analytics
// ============================================

import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

interface LogDownloadInput {
  email: string;
  productId: string;
  ipAddress?: string;
  success: boolean;
}

export async function logDownload(data: LogDownloadInput): Promise<void> {
  await adminDb.collection("download_logs").add({
    email: data.email,
    productId: data.productId,
    ipAddress: data.ipAddress ?? "unknown",
    success: data.success,
    timestamp: FieldValue.serverTimestamp(),
  });
}