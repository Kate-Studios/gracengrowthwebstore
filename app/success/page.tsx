"use client";

// app/(public)/success/page.tsx
// Grace N Growth — Post-Purchase Success Page
//
// What this page does:
//   1. Reads the Stripe session_id from the URL (?session_id=cs_xxx)
//   2. Calls POST /api/verify-session to confirm the payment is real
//      and get back the product + customer email
//   3. Calls POST /api/download to get a signed, time-limited download URL
//   4. Shows the download button only if both checks pass
//
// SECURITY: The frontend never trusts itself.
//   - The session_id alone proves nothing — Stripe sends everyone here
//     even if they game the URL. The /api/verify-session route is what
//     actually confirms payment happened via Stripe's API.
//   - The /api/download route checks Firebase for a paid order before
//     issuing any signed URL. No order = no URL.
//
// EDGE CASES handled:
//   - User closes tab after payment → email contains download link
//   - No session_id in URL → shows generic fallback with email lookup
//   - Webhook hasn't fired yet → short polling with retry
//   - Already has account → prompted to log in for dashboard access

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

// ─── Types ────────────────────────────────────────────────────────────────────
type PageStatus =
  | "loading"       // verifying session with Stripe
  | "retrying"      // webhook hasn't fired yet, polling
  | "ready"         // verified — show download button
  | "downloading"   // generating signed URL
  | "downloaded"    // URL issued, link clicked
  | "no_session"    // no session_id in URL — show email lookup
  | "error";        // something went wrong

interface SessionData {
  productId: string;
  productTitle: string;
  productSubtitle?: string;
  email: string;
  amountPaid: number; // cents
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatPrice(cents: number) {
  return "$" + (cents / 100).toFixed(2).replace(".00", "");
}

function CheckCircle({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="9" fill="#EBF3EE" stroke="#C2D9CB" strokeWidth="1" />
      <path d="M6 10L8.5 12.5L14 7.5" stroke="#8FAF9A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Email Lookup (no session_id fallback) ────────────────────────────────────
function EmailLookup() {
  const [email, setEmail] = useState("");
  const [productId, setProductId] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !productId) return;
    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, productId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "No purchase found for that email.");
      }

      setDownloadUrl(data.url);
      setStatus("success");
    } catch (err: any) {
      setErrorMsg(err.message);
      setStatus("error");
    }
  }

  if (status === "success" && downloadUrl) {
    return (
      <div className="text-center">
        <div className="w-14 h-14 rounded-full bg-[#EBF3EE] border border-[#C2D9CB] flex items-center justify-center mx-auto mb-4 text-2xl">
          ✅
        </div>
        <h3 className="text-lg font-semibold text-[#2C2B28] mb-2">Purchase verified</h3>
        <p className="text-sm font-light text-[#5A5955] mb-5">
          Here's your download link. It expires in 15 minutes.
        </p>
        <a
          href={downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2.5 bg-[#2C2B28] text-[#F7F4EF] font-semibold px-7 py-3.5 rounded-xl transition-all duration-200 shadow-[0_0_0_1px_rgba(44,43,40,0.1),0_0_20px_rgba(123,167,188,0.18)] hover:shadow-[0_0_0_1px_rgba(44,43,40,0.15),0_0_28px_rgba(123,167,188,0.3),0_6px_20px_rgba(44,43,40,0.2)] hover:-translate-y-0.5"
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none">
            <path d="M10 3v10M6 9l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3 17h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Download your file
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleLookup} className="flex flex-col gap-3">
      <p className="text-sm font-light text-[#5A5955] mb-1">
        Enter the email you used at checkout and your product ID to access your download.
      </p>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email used at checkout"
        className="w-full bg-[#F7F4EF] border border-[#D8D6D0] rounded-xl px-4 py-3 text-sm font-light text-[#2C2B28] placeholder-[#B0AEA8] focus:outline-none focus:border-[#7BA7BC] focus:shadow-[0_0_0_3px_rgba(123,167,188,0.12)] transition-all"
      />
      <input
        type="text"
        required
        value={productId}
        onChange={(e) => setProductId(e.target.value)}
        placeholder="Product ID (e.g. reverence-in-church)"
        className="w-full bg-[#F7F4EF] border border-[#D8D6D0] rounded-xl px-4 py-3 text-sm font-light text-[#2C2B28] placeholder-[#B0AEA8] focus:outline-none focus:border-[#7BA7BC] focus:shadow-[0_0_0_3px_rgba(123,167,188,0.12)] transition-all"
      />
      <button
        type="submit"
        disabled={status === "loading"}
        className="bg-[#2C2B28] text-[#F7F4EF] font-semibold py-3 rounded-xl text-sm transition-all duration-200 disabled:opacity-60 shadow-[0_0_0_1px_rgba(44,43,40,0.1),0_0_16px_rgba(123,167,188,0.15)] hover:shadow-[0_0_0_1px_rgba(44,43,40,0.15),0_0_20px_rgba(123,167,188,0.25)] hover:-translate-y-px"
      >
        {status === "loading" ? "Looking up your purchase…" : "Access my download"}
      </button>
      {status === "error" && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {errorMsg}
        </p>
      )}
    </form>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SuccessPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const [status, setStatus] = useState<PageStatus>(
    sessionId ? "loading" : "no_session"
  );
  const [session, setSession] = useState<SessionData | null>(null);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const MAX_RETRIES = 5;

  // ── Step 1: Verify the Stripe session ──────────────────────────────────────
  const verifySession = useCallback(async (attempt = 0) => {
    if (!sessionId) return;

    try {
      const res = await fetch("/api/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      const data = await res.json();

      if (res.status === 202) {
        // Webhook hasn't fired yet — order not in Firebase yet
        // Retry up to MAX_RETRIES times with exponential backoff
        if (attempt < MAX_RETRIES) {
          setStatus("retrying");
          setRetryCount(attempt + 1);
          const delay = Math.min(1000 * 2 ** attempt, 8000); // 1s, 2s, 4s, 8s, 8s
          setTimeout(() => verifySession(attempt + 1), delay);
        } else {
          // Webhook failed — show email fallback
          setStatus("error");
          setErrorMsg(
            "Your payment was received but we're still processing your order. " +
            "Check your email for a download link, or contact us."
          );
        }
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Could not verify your purchase.");
      }

      setSession(data);
      setStatus("ready");
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err.message);
    }
  }, [sessionId]);

  useEffect(() => {
    if (sessionId) {
      verifySession(0);
    }
  }, [sessionId, verifySession]);

  // ── Step 2: Request signed download URL ────────────────────────────────────
  async function handleDownload() {
    if (!session) return;
    setStatus("downloading");

    try {
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: session.email,
          productId: session.productId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not generate download link.");
      }

      setDownloadUrl(data.url);
      setStatus("downloaded");

      // Auto-trigger download
      const a = document.createElement("a");
      a.href = data.url;
      a.download = "";
      a.click();
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err.message);
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen bg-[#F7F4EF] flex flex-col"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300&display=swap');`}</style>

      {/* ── NAV ── */}
      <header className="border-b border-[#D8D6D0] bg-[#F7F4EF]/90 backdrop-blur-md">
        <nav className="max-w-5xl mx-auto px-8 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-[#5A5955] hover:text-[#2C2B28] transition-colors">
            <div className="w-7 h-7 rounded-full bg-[#EDE9E1] border border-[#D8D6D0] flex items-center justify-center text-xs">✦</div>
            Grace N Growth
          </Link>
          <Link href="/products" className="text-sm font-medium text-[#5A5955] hover:text-[#2C2B28] transition-colors">
            Browse Resources
          </Link>
        </nav>
      </header>

      {/* ── MAIN ── */}
      <main className="flex-1 flex items-start justify-center px-4 py-16">
        <div className="w-full max-w-lg">

          {/* ══ LOADING — verifying with Stripe ══ */}
          {(status === "loading" || status === "retrying") && (
            <div className="bg-white border border-[#D8D6D0] rounded-2xl shadow-[0_4px_24px_rgba(44,43,40,0.07)] p-10 text-center">
              <div className="w-14 h-14 rounded-full bg-[#E8F1F5] border border-[#B8D4E0] flex items-center justify-center mx-auto mb-6">
                <svg className="w-6 h-6 text-[#7BA7BC] animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.2" />
                  <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-[#2C2B28] tracking-tight mb-2">
                {status === "retrying" ? "Almost there…" : "Confirming your payment"}
              </h2>
              <p className="text-sm font-light text-[#8C8A84] leading-relaxed">
                {status === "retrying"
                  ? `We're confirming your order with Stripe. Attempt ${retryCount} of ${MAX_RETRIES}…`
                  : "We're verifying your purchase with Stripe. This takes just a moment."}
              </p>
              {status === "retrying" && (
                <div className="mt-5 flex justify-center gap-1.5">
                  {Array.from({ length: MAX_RETRIES }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-1.5 h-1.5 rounded-full transition-colors ${
                        i < retryCount ? "bg-[#7BA7BC]" : "bg-[#D8D6D0]"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══ READY — download button ══ */}
          {status === "ready" && session && (
            <div className="flex flex-col gap-4">
              {/* Success header */}
              <div className="bg-white border border-[#D8D6D0] rounded-2xl shadow-[0_4px_24px_rgba(44,43,40,0.07)] overflow-hidden">
                {/* Green top band */}
                <div className="h-1.5 w-full bg-gradient-to-r from-[#C2D9CB] via-[#8FAF9A] to-[#C2D9CB]" />

                <div className="p-8 text-center">
                  {/* Success icon */}
                  <div className="w-16 h-16 rounded-full bg-[#EBF3EE] border-2 border-[#C2D9CB] flex items-center justify-center mx-auto mb-5">
                    <svg className="w-8 h-8 text-[#8FAF9A]" viewBox="0 0 24 24" fill="none">
                      <path d="M5 13L9 17L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>

                  <div className="text-xs font-semibold tracking-widest uppercase text-[#8FAF9A] mb-2">
                    Payment confirmed
                  </div>
                  <h1 className="text-2xl font-bold text-[#2C2B28] tracking-tight mb-1">
                    Thank you for your purchase
                  </h1>
                  <p className="text-sm font-light text-[#8C8A84]">
                    A receipt has been sent to{" "}
                    <span className="font-medium text-[#5A5955]">{session.email}</span>
                  </p>
                </div>

                {/* Order summary */}
                <div className="mx-6 mb-6 bg-[#F7F4EF] border border-[#D8D6D0] rounded-xl p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#EDE9E1] border border-[#D8D6D0] flex items-center justify-center text-lg shrink-0">
                    📄
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-[#2C2B28] leading-snug truncate">
                      {session.productTitle}
                    </div>
                    {session.productSubtitle && (
                      <div className="text-xs font-light italic text-[#8C8A84] truncate">
                        {session.productSubtitle}
                      </div>
                    )}
                  </div>
                  <div className="text-sm font-bold text-[#2C2B28] shrink-0">
                    {formatPrice(session.amountPaid)}
                  </div>
                </div>

                {/* Download button */}
                <div className="px-6 pb-6 flex flex-col gap-3">
                  <button
                    onClick={handleDownload}
                    className="w-full flex items-center justify-center gap-3 bg-[#2C2B28] text-[#F7F4EF] font-semibold py-4 rounded-xl text-base transition-all duration-200 shadow-[0_0_0_1px_rgba(44,43,40,0.1),0_0_20px_rgba(123,167,188,0.18)] hover:shadow-[0_0_0_1px_rgba(44,43,40,0.15),0_0_28px_rgba(123,167,188,0.3),0_6px_20px_rgba(44,43,40,0.2)] hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none">
                      <path d="M10 3v10M6 9l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M3 17h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    Download your file
                  </button>

                  {/* Trust signals */}
                  <div className="flex items-center justify-center gap-4">
                    {[
                      "Instant PDF download",
                      "Link expires in 15 min",
                      "Re-download in your account",
                    ].map((t) => (
                      <div key={t} className="flex items-center gap-1 text-[10px] font-light text-[#B0AEA8]">
                        <CheckCircle size={12} />
                        {t}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Account prompt */}
              <div className="bg-[#E8F1F5] border border-[#B8D4E0] rounded-2xl p-5 flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-white border border-[#B8D4E0] flex items-center justify-center text-base shrink-0">
                  🔑
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[#2C2B28] mb-1">
                    Create a free account to re-download anytime
                  </div>
                  <p className="text-xs font-light text-[#5A5955] leading-relaxed mb-3">
                    Your purchase is tied to{" "}
                    <span className="font-medium">{session.email}</span>. Create an account
                    with that email and your download will be waiting in your dashboard — forever.
                  </p>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7BA7BC] hover:text-[#5A8FA4] transition-colors"
                  >
                    Create free account →
                  </Link>
                </div>
              </div>

              {/* What's next */}
              <div className="bg-white border border-[#D8D6D0] rounded-2xl p-5">
                <div className="text-xs font-semibold tracking-widest uppercase text-[#B0AEA8] mb-4">
                  What's next
                </div>
                <div className="flex flex-col gap-3">
                  {[
                    {
                      icon: "📬",
                      title: "Check your inbox",
                      desc: "Your receipt and download link are on their way to " + session.email,
                    },
                    {
                      icon: "🖨️",
                      title: "Print and teach",
                      desc: "Print as many copies as you need — your purchase covers your whole classroom.",
                    },
                    {
                      icon: "📦",
                      title: "Explore more resources",
                      desc: "Browse the full library for more lessons, crafts, and printables.",
                    },
                  ].map(({ icon, title, desc }) => (
                    <div key={title} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#F7F4EF] border border-[#D8D6D0] flex items-center justify-center text-sm shrink-0">
                        {icon}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-[#2C2B28]">{title}</div>
                        <div className="text-xs font-light text-[#8C8A84] leading-relaxed">{desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ══ DOWNLOADING — generating URL ══ */}
          {status === "downloading" && (
            <div className="bg-white border border-[#D8D6D0] rounded-2xl shadow-[0_4px_24px_rgba(44,43,40,0.07)] p-10 text-center">
              <div className="w-14 h-14 rounded-full bg-[#EBF3EE] border border-[#C2D9CB] flex items-center justify-center mx-auto mb-5">
                <svg className="w-6 h-6 text-[#8FAF9A] animate-bounce" viewBox="0 0 20 20" fill="none">
                  <path d="M10 3v10M6 9l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M3 17h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-[#2C2B28] tracking-tight mb-2">
                Preparing your download
              </h2>
              <p className="text-sm font-light text-[#8C8A84]">
                Generating a secure download link…
              </p>
            </div>
          )}

          {/* ══ DOWNLOADED — link issued ══ */}
          {status === "downloaded" && downloadUrl && (
            <div className="bg-white border border-[#D8D6D0] rounded-2xl shadow-[0_4px_24px_rgba(44,43,40,0.07)] p-8 text-center">
              <div className="w-14 h-14 rounded-full bg-[#EBF3EE] border border-[#C2D9CB] flex items-center justify-center mx-auto mb-5 text-2xl">
                ✅
              </div>
              <h2 className="text-xl font-semibold text-[#2C2B28] tracking-tight mb-2">
                Your download has started
              </h2>
              <p className="text-sm font-light text-[#5A5955] leading-relaxed mb-6">
                If it didn't start automatically, click the button below.
                This link expires in 15 minutes.
              </p>
              <div className="flex flex-col gap-3">
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 bg-[#2C2B28] text-[#F7F4EF] font-semibold px-7 py-3.5 rounded-xl transition-all duration-200 shadow-[0_0_0_1px_rgba(44,43,40,0.1),0_0_20px_rgba(123,167,188,0.18)] hover:shadow-[0_0_0_1px_rgba(44,43,40,0.15),0_0_28px_rgba(123,167,188,0.3)] hover:-translate-y-0.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none">
                    <path d="M10 3v10M6 9l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M3 17h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  Download again
                </a>
                <Link
                  href="/products"
                  className="text-sm font-medium text-[#5A5955] hover:text-[#2C2B28] transition-colors"
                >
                  Browse more resources →
                </Link>
              </div>
            </div>
          )}

          {/* ══ NO SESSION — email lookup fallback ══ */}
          {status === "no_session" && (
            <div className="bg-white border border-[#D8D6D0] rounded-2xl shadow-[0_4px_24px_rgba(44,43,40,0.07)] p-8">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-[#E8F1F5] border border-[#B8D4E0] flex items-center justify-center mx-auto mb-4 text-xl">
                  📬
                </div>
                <h2 className="text-xl font-semibold text-[#2C2B28] tracking-tight mb-1">
                  Access your download
                </h2>
                <p className="text-sm font-light text-[#8C8A84]">
                  Look up your purchase using the email you checked out with.
                </p>
              </div>
              <EmailLookup />
              <div className="mt-5 pt-5 border-t border-[#EDE9E1] text-center">
                <p className="text-xs font-light text-[#8C8A84]">
                  Have an account?{" "}
                  <Link href="/login" className="font-medium text-[#7BA7BC] hover:text-[#5A8FA4] transition-colors">
                    Sign in to access all your downloads
                  </Link>
                </p>
              </div>
            </div>
          )}

          {/* ══ ERROR ══ */}
          {status === "error" && (
            <div className="bg-white border border-[#D8D6D0] rounded-2xl shadow-[0_4px_24px_rgba(44,43,40,0.07)] p-8">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-4 text-xl">
                  ⚠️
                </div>
                <h2 className="text-xl font-semibold text-[#2C2B28] tracking-tight mb-2">
                  Something went wrong
                </h2>
                <p className="text-sm font-light text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 mb-4">
                  {errorMsg}
                </p>
                <p className="text-sm font-light text-[#5A5955] leading-relaxed">
                  Your payment was processed by Stripe. Check your email for a
                  receipt and download link, or use the lookup below.
                </p>
              </div>

              <EmailLookup />

              <div className="mt-5 pt-5 border-t border-[#EDE9E1] space-y-3">
                <button
                  onClick={() => { setStatus("loading"); verifySession(0); }}
                  className="w-full bg-[#F7F4EF] border border-[#D8D6D0] text-[#5A5955] text-sm font-medium py-3 rounded-xl hover:bg-[#EDE9E1] hover:border-[#B0AEA8] transition-all duration-200"
                >
                  Try verifying again
                </button>
                <p className="text-center text-xs font-light text-[#8C8A84]">
                  Still having trouble?{" "}
                  <Link href="/about" className="font-medium text-[#7BA7BC] hover:text-[#5A8FA4] transition-colors">
                    Contact us
                  </Link>
                </p>
              </div>
            </div>
          )}

          {/* ── Browse more — shown in ready/downloaded states ── */}
          {(status === "ready" || status === "downloaded") && (
            <div className="text-center mt-6">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#5A5955] hover:text-[#2C2B28] transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none">
                  <path d="M4 10H16M12 6L16 10L12 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Browse more resources
              </Link>
            </div>
          )}

        </div>
      </main>

      {/* ── FOOTER ── */}
      <footer className="border-t border-[#D8D6D0] bg-[#EDE9E1] py-6 px-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-light text-[#8C8A84]">
          <span>© {new Date().getFullYear()} Grace N Growth. All rights reserved.</span>
          <div className="flex gap-5">
            <Link href="/products" className="hover:text-[#2C2B28] transition-colors">Resources</Link>
            <Link href="/login" className="hover:text-[#2C2B28] transition-colors">My Account</Link>
            <Link href="/privacy" className="hover:text-[#2C2B28] transition-colors">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}