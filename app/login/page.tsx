"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";

type Tab = "signin" | "signup" | "reset";

export default function LoginPage() {
  const router = useRouter();

  const {
    user,
    loading,
    emailVerified,
    signIn,
    signUp,
    resetPassword,
  } = useAuth();

  const [tab, setTab] = useState<Tab>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (loading || busy || !user) return;

    router.replace(
      emailVerified ? "/dashboard" : "/verify-email"
    );
  }, [user, loading, busy, emailVerified, router]);

  function changeTab(nextTab: Tab) {
    setTab(nextTab);
    setError("");
    setMessage("");
    setPassword("");
  }

  function getFriendlyError(err: unknown): string {
    const code =
      typeof err === "object" &&
      err !== null &&
      "code" in err
        ? String(err.code)
        : "";

    const messages: Record<string, string> = {
      "auth/invalid-email":
        "Please enter a valid email address.",

      "auth/invalid-credential":
        "Invalid email or password.",

      "auth/user-not-found":
        "Invalid email or password.",

      "auth/wrong-password":
        "Invalid email or password.",

      "auth/email-already-in-use":
        "Unable to create an account. Try signing in or resetting your password.",

      "auth/weak-password":
        "Please choose a stronger password.",

      "auth/password-does-not-meet-requirements":
        "Your password does not meet the security requirements.",

      "auth/too-many-requests":
        "Too many attempts. Please try again later.",

      "auth/network-request-failed":
        "Connection failed. Please check your internet connection.",

      "auth/user-disabled":
        "Unable to sign in. Please contact support.",
    };

    return (
      messages[code] ??
      "Something went wrong. Please try again."
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    try {
      if (tab === "signin") {
        await signIn(normalizedEmail, password);
      }

      if (tab === "signup") {
        await signUp(normalizedEmail, password);
        router.replace("/verify-email");
      }

      if (tab === "reset") {
        try {
          await resetPassword(normalizedEmail);
        } catch (err) {
          const code =
            typeof err === "object" &&
            err !== null &&
            "code" in err
              ? String(err.code)
              : "";

          if (code !== "auth/user-not-found") {
            throw err;
          }
        }

        setMessage(
          "If an account exists with that email address, a password reset link will be sent."
        );
      }
    } catch (err) {
      setError(getFriendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading || user) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-cream-100">
        <p className="text-sm text-stone-700">
          Checking your account...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-cream-100 px-4 py-16">
      <div className="w-full max-w-md">
        <div className="card-premium p-8">

          {/* Page heading */}
          <div className="mb-7 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
              {tab === "signin" && "Welcome back"}
              {tab === "signup" && "Create your account"}
              {tab === "reset" && "Reset your password"}
            </h1>

            <p className="mt-2 text-sm text-stone-700">
              {tab === "signin" &&
                "Sign in to access your purchased resources."}

              {tab === "signup" &&
                "Create an account to manage your purchases."}

              {tab === "reset" &&
                "Enter your email to recover your account."}
            </p>
          </div>

          {/* Sign-in and registration tabs */}
          {tab !== "reset" && (
            <div className="mb-6 flex rounded-xl border border-stone-300 bg-stone-200 p-1">
              {(["signin", "signup"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={busy}
                  onClick={() => changeTab(item)}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                    tab === item
                      ? "bg-cream-100 text-stone-900 shadow-soft"
                      : "text-stone-700 hover:text-stone-900"
                  }`}
                >
                  {item === "signin" ? "Sign in" : "Sign up"}
                </button>
              ))}
            </div>
          )}

          {/* Authentication form */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
          >
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium text-stone-900"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                maxLength={254}
                disabled={busy}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-premium w-full"
              />
            </div>

            {tab !== "reset" && (
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-medium text-stone-900"
                >
                  Password
                </label>

                <input
                  id="password"
                  type="password"
                  required
                  autoComplete={
                    tab === "signup"
                      ? "new-password"
                      : "current-password"
                  }
                  minLength={tab === "signup" ? 12 : undefined}
                  disabled={busy}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-premium w-full"
                />

                {tab === "signup" && (
                  <p className="mt-2 text-xs text-stone-600">
                    Use at least 12 characters.
                  </p>
                )}
              </div>
            )}

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Success message */}
            {message && (
              <div
                role="status"
                className="rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800"
              >
                {message}
              </div>
            )}

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={busy}
              disabled={busy}
              className="mt-1"
            >
              {tab === "signin" && "Sign in"}
              {tab === "signup" && "Create account"}
              {tab === "reset" && "Send reset link"}
            </Button>

            {tab === "signin" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => changeTab("reset")}
                className="text-center text-xs text-stone-700 underline hover:text-stone-900"
              >
                Forgot your password?
              </button>
            )}

            {tab === "reset" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => changeTab("signin")}
                className="text-center text-xs text-stone-700 underline hover:text-stone-900"
              >
                Back to sign in
              </button>
            )}
          </form>

          {/* Guest purchase information */}
          <div className="mt-6 rounded-xl border border-stone-300 bg-stone-200 px-4 py-3 text-xs leading-relaxed text-stone-700">
            <span className="font-semibold text-stone-900">
              Purchased as a guest?
            </span>{" "}
            Use the same email address you used at checkout
            when creating your account.
          </div>

        </div>
      </div>
    </main>
  );
}