// ============================================
// app/(public)/success/page.tsx
// Post-purchase success page
// Confirms purchase and directs user to access download
// Does NOT grant access — webhook already handled that
// ============================================

import Link from "next/link";
import { Button } from "@/components/ui/Button";

export const metadata = {
  title: "Purchase Complete | Your Store",
};

export default function SuccessPage() {
  return (
    <main className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">

        {/* Success icon */}
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg
            className="w-8 h-8 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          Purchase complete!
        </h1>

        <p className="text-gray-600 mb-2">
          Thank you for your purchase. Your receipt and download link have been
          sent to your email.
        </p>

        <p className="text-gray-500 text-sm mb-8">
          Didn't get the email? Check your spam folder, or access your download
          directly from your dashboard.
        </p>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <Link href="/dashboard/downloads">
            <Button size="lg" fullWidth>
              Access My Downloads
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline" fullWidth>
              Log in to Dashboard
            </Button>
          </Link>
          <Link href="/products">
            <Button size="lg" variant="ghost" fullWidth>
              Browse More Products
            </Button>
          </Link>
        </div>

        {/* Support note */}
        <p className="text-gray-400 text-xs mt-8">
          Need help? Email us at{" "}
          <a
            href="mailto:support@yourdomain.com"
            className="underline hover:text-gray-600"
          >
            support@yourdomain.com
          </a>
        </p>

      </div>
    </main>
  );
}
