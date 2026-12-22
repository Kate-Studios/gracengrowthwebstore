"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";

export default function VerifyEmailPage() {
  const router = useRouter();

  const {
    user,
    loading,
    emailVerified,
    resendVerification,
    refreshUser,
    logOut,
  } = useAuth();

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
    } else if (emailVerified) {
      router.replace("/dashboard");
    }
  }, [user, loading, emailVerified, router]);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setCooldown((previous) => previous - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function handleCheckVerification() {
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const verified = await refreshUser();

      if (verified) {
        router.replace("/dashboard");
      } else {
        setError(
          "Your email is not verified yet. Please check your inbox."
        );
      }
    } catch {
      setError("Unable to check verification. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    if (cooldown > 0) return;

    setBusy(true);
    setMessage("");
    setError("");

    try {
      await resendVerification();
      setMessage("Verification email sent. Please check your inbox.");
      setCooldown(60);
    } catch {
      setError(
        "Unable to resend the email. Please wait and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setError("");

    try {
      await logOut();
      router.replace("/login");
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user || emailVerified) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-cream-100">
        <p className="text-sm text-stone-700">
          Checking your account...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-cream-100 px-4 py-16">
      <div className="card-premium w-full max-w-md p-8">

        <div className="mb-6 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-stone-300 bg-stone-200">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8 text-stone-700"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
          </div>

          <h1 className="text-2xl font-semibold text-stone-900">
            Verify your email
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-stone-700">
            Please verify your email address to protect your
            account and access your purchased resources.
          </p>
        </div>

        <div className="mb-6 rounded-xl border border-stone-300 bg-stone-200 p-4 text-center">
          <p className="text-xs text-stone-600">
            Your email address
          </p>

          <p className="mt-1 break-all text-sm font-semibold text-stone-900">
            {user.email}
          </p>
        </div>

        {message && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-green-300 bg-green-50 p-3 text-sm text-green-800"
          >
            {message}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-4">
          <Button
            fullWidth
            size="lg"
            disabled={busy}
            onClick={handleCheckVerification}
          >
            I have verified my email
          </Button>

          <button
            type="button"
            disabled={busy || cooldown > 0}
            onClick={handleResend}
            className="rounded-xl border border-stone-300 px-4 py-3 text-sm font-medium text-stone-800 transition-colors hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cooldown > 0
              ? `Resend email in ${cooldown}s`
              : "Resend verification email"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleSignOut}
            className="text-sm text-stone-700 underline hover:text-stone-900 disabled:opacity-50"
          >
            Sign out
          </button>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-stone-600">
          Can't find the email? Check your spam or junk folder.
        </p>

      </div>
    </main>
  );
}