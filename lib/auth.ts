// ============================================
// lib/auth.ts
// Server-side authentication and authorization
// Never import this file into client components
// ============================================

import "server-only";

import { adminAuth } from "@/lib/firebase-admin";

export interface AuthenticatedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number = 401
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export async function requireAuth(
  request: Request
): Promise<AuthenticatedUser> {
  const authorization = request.headers.get("authorization");

  if (!authorization) {
    throw new AuthError("Authentication required.", 401);
  }

  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    throw new AuthError("Invalid authorization header.", 401);
  }

  const token = match[1];

  try {
    // Verify token validity and check for revocation.
    const decodedToken = await adminAuth.verifyIdToken(
      token,
      true
    );

    // Retrieve the current account information.
    const user = await adminAuth.getUser(decodedToken.uid);

    if (user.disabled) {
      throw new AuthError("Account access denied.", 403);
    }

    if (
      !user.email ||
      !user.emailVerified ||
      !decodedToken.email_verified
    ) {
      throw new AuthError(
        "Email verification required.",
        403
      );
    }

    // Reject tokens containing outdated email information.
    if (
      !decodedToken.email ||
      decodedToken.email.toLowerCase() !==
        user.email.toLowerCase()
    ) {
      throw new AuthError(
        "Please sign in again.",
        401
      );
    }

    return {
      uid: user.uid,
      email: user.email.trim().toLowerCase(),
      emailVerified: true,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      throw error;
    }

    throw new AuthError(
      "Unable to authenticate your session. Please sign in again.",
      401
    );
  }
}