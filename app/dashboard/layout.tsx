"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

const navigation = [
  {
    name: "Overview",
    href: "/dashboard",
  },
  {
    name: "My Downloads",
    href: "/dashboard/downloads",
  },
  {
    name: "Order History",
    href: "/dashboard/orders",
  },
  {
    name: "Account Settings",
    href: "/dashboard/settings",
  },
];

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const {
    user,
    loading,
    emailVerified,
    logOut,
  } = useAuth();

  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!emailVerified) {
      router.replace("/verify-email");
    }
  }, [user, loading, emailVerified, router]);

  async function handleSignOut() {
    setSigningOut(true);
    setError("");

    try {
      await logOut();
      router.replace("/login");
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  if (loading || !user || !emailVerified) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-cream-100">
        <div className="flex flex-col items-center gap-4">
          <div
            aria-hidden="true"
            className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-stone-900"
          />

          <p
            role="status"
            className="text-sm text-stone-700"
          >
            Checking your account...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[75vh] bg-cream-100">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

        {/* Dashboard heading */}
        <div className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-stone-600">
            Grace N Growth
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
            My Account
          </h1>

          <p className="mt-2 text-sm text-stone-700">
            Manage your purchases and digital resources.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">

          {/* Customer sidebar */}
          <aside>
            <div className="card-premium p-5">

              {/* Account information */}
              <div className="mb-5 border-b border-stone-300 pb-5">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-stone-300 bg-stone-200 text-lg font-semibold text-stone-800">
                  {user.email?.charAt(0).toUpperCase() ?? "U"}
                </div>

                <p className="text-sm font-semibold text-stone-900">
                  My Account
                </p>

                <p className="mt-1 break-all text-xs text-stone-600">
                  {user.email}
                </p>

                <span className="mt-3 inline-flex rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-800">
                  Verified account
                </span>
              </div>

              {/* Navigation */}
              <nav
                aria-label="Customer dashboard"
                className="flex flex-col gap-2"
              >
                {navigation.map((item) => {
                  const active =
                    item.href === "/dashboard"
                      ? pathname === item.href
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                        active
                          ? "bg-stone-900 text-white shadow-soft"
                          : "text-stone-700 hover:bg-stone-200 hover:text-stone-900"
                      }`}
                    >
                      {item.name}
                    </Link>
                  );
                })}
              </nav>

              {/* Store and sign-out controls */}
              <div className="mt-5 flex flex-col gap-2 border-t border-stone-300 pt-5">
                <Link
                  href="/products"
                  className="rounded-xl px-4 py-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-200"
                >
                  Browse Resources
                </Link>

                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="rounded-xl px-4 py-3 text-left text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                >
                  {signingOut ? "Signing out..." : "Sign out"}
                </button>

                {error && (
                  <p
                    role="alert"
                    className="px-4 text-xs text-red-700"
                  >
                    {error}
                  </p>
                )}
              </div>

            </div>
          </aside>

          {/* Dashboard page content */}
          <section className="min-w-0">
            {children}
          </section>

        </div>
      </div>
    </main>
  );
}