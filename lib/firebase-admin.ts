// ============================================
// lib/firebase-admin.ts
// Firebase ADMIN SDK
// Server-side ONLY — never import this in frontend
// This is what generates secure signed download URLs
// ============================================
import "server-only";
import { initializeApp, getApps, cert, App } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { getAuth } from "firebase-admin/auth";

// The private key comes as a string with literal \n characters
// This replaces them with real newlines so the key is valid
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(
  /\\n/g,
  "\n"
);

let app: App;

// Prevent duplicate initialization in Next.js dev mode
if (!getApps().length) {
  app = initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_ADMIN_PROJECT_ID!,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL!,
      privateKey,
    }),
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  });
} else {
  app = getApps()[0];
}

// Admin Firestore — full read/write access, bypasses security rules
export const adminDb = getFirestore(app);

// Admin Storage — required for generating signed URLs
export const adminStorage = getStorage(app);

// Admin Auth — verify tokens server-side
export const adminAuth = getAuth(app);