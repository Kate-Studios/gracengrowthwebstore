"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Product } from "@/types";
import { getFeaturedProducts } from "@/data/products";

// app/(public)/page.tsx
// Grace N Growth — Homepage
// Tailwind version using theme tokens + reusable component classes

// ─── Email Form ───────────────────────────────────────────────────────────────
function EmailForm({
  dark = false,
  placeholder = "Your email address",
  buttonText = "Send my free kit",
}: {
  dark?: boolean;
  placeholder?: string;
  buttonText?: string;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;

    setStatus("loading");

    try {
      const res = await fetch("/api/beehiiv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) throw new Error("Subscription failed");

      setStatus("success");
      setEmail("");
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div
        className={`flex items-center gap-3 rounded-full px-5 py-3.5 text-sm font-medium ${
          dark
            ? "border border-white/20 bg-white/10 text-white"
            : "border border-green-300 bg-green-100 text-green-600"
        }`}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M7 10L9 12L13 8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Check your inbox — your free kit is on its way.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-[460px] flex-col gap-3 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={placeholder}
        className={
          dark
            ? "min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-light text-white placeholder:text-white/35 transition-all focus:border-blue-300 focus:outline-none focus:ring-4 focus:ring-blue-300/15"
            : "input-premium min-w-0 flex-1"
        }
      />

      <button
        type="submit"
        disabled={status === "loading"}
        className={
          dark
            ? "whitespace-nowrap rounded-full bg-cream-100 px-6 py-3 text-sm font-semibold text-stone-900 transition-all duration-200 hover:-translate-y-px hover:bg-white disabled:opacity-60"
            : "btn-primary whitespace-nowrap disabled:opacity-60"
        }
      >
        {status === "loading" ? "Sending…" : buttonText}
      </button>

      {status === "error" && (
        <p className="mt-1 w-full text-xs text-red-500">
          Something went wrong. Please try again.
        </p>
      )}
    </form>
  );
}

// ─── Product Card ─────────────────────────────────────────────────────────────
// Uses our shared Product type from types/index.ts
// Derives display features from product fields — no hardcoded features array
function ProductCard({ product }: { product: Product }) {
  const dollars = (product.price / 100).toFixed(2).replace(".00", "");

  const features = [
    product.type === "digital" ? "Printable PDF, letter-size" : "Physical product",
    product.fileSize ? `File size: ${product.fileSize}` : "Instant download",
    `Version ${product.version ?? "1.0"}`,
  ];

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group card-premium card-premium-hover flex flex-col overflow-hidden"
    >
      {/* Product image */}
      <div className="relative aspect-square overflow-hidden bg-stone-200">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-5xl">
            📄
          </div>
        )}

        <div className="badge-soft-green absolute left-3 top-3">
          {product.type === "digital" ? "Digital" : "Physical"}
        </div>
      </div>

      {/* Product info */}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="mb-1 text-[15px] font-semibold leading-snug tracking-tight text-stone-900 transition-colors group-hover:text-blue-500">
          {product.title}
        </h3>

        <p className="mb-4 flex-1 text-[13px] font-light leading-relaxed text-stone-800">
          {product.description}
        </p>

        {/* Features derived from product data */}
        <ul className="mb-5 flex flex-col gap-2">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-2.5 text-xs text-stone-800">
              <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-green-300 bg-green-100">
                <svg className="h-2 w-2" viewBox="0 0 10 10" fill="none">
                  <path
                    d="M2 5L4 7L8 3"
                    stroke="#8FAF9A"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              {feature}
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between border-t border-stone-300 pt-4">
          <div>
            <div className="text-xl font-bold tracking-tight text-stone-900">
              ${dollars}
            </div>
            <div className="mt-0.5 text-[10px] font-light text-stone-700">
              instant download
            </div>
          </div>

          <span className="btn-primary px-4 py-2.5 text-xs">Get resource</span>
        </div>
      </div>
    </Link>
  );
}

// ─── Hero Grid ────────────────────────────────────────────────────────────────
// Pulls first 3 featured products for the hero image grid
// Gracefully handles fewer than 3 products
function HeroGrid({ products }: { products: Product[] }) {
  const [main, second, third] = products;

  return (
    <div className="grid grid-cols-2 gap-3">
      {main && (
        <div className="card-premium relative col-span-2 aspect-video overflow-hidden">
          {main.image ? (
            <Image src={main.image} alt={main.title} fill className="object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-stone-200 text-5xl">
              📄
            </div>
          )}
          <div className="absolute bottom-3 left-3 rounded-full border border-stone-300 bg-cream-100/90 px-3 py-1 text-xs font-medium text-stone-800 backdrop-blur-sm">
            {main.title}
          </div>
        </div>
      )}

      {second && (
        <div className="card-premium relative aspect-square overflow-hidden rounded-2xl">
          {second.image ? (
            <Image src={second.image} alt={second.title} fill className="object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-stone-200 text-4xl">
              📄
            </div>
          )}
          <div className="absolute bottom-2 left-2 rounded-full border border-stone-300 bg-cream-100/90 px-2.5 py-1 text-[10px] font-medium text-stone-800 backdrop-blur-sm">
            {second.title}
          </div>
        </div>
      )}

      {third && (
        <div className="card-premium relative aspect-square overflow-hidden rounded-2xl">
          {third.image ? (
            <Image src={third.image} alt={third.title} fill className="object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-stone-200 text-4xl">
              📄
            </div>
          )}
          <div className="absolute bottom-2 left-2 rounded-full border border-stone-300 bg-cream-100/90 px-2.5 py-1 text-[10px] font-medium text-stone-800 backdrop-blur-sm">
            {third.title}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function HomePage() {
  // Pulls from data/products.ts — set featured: true on any product to show it here
  const featuredProducts = getFeaturedProducts();

  return (
    <div className="min-h-screen bg-cream-100">

      {/* ── NAV ── */}
      <header className="sticky top-0 z-50 border-b border-stone-300 bg-cream-100/90 backdrop-blur-md">
        <nav className="container-site flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-stone-300 bg-stone-200">
              <Image
                src="/logo.png"
                alt="Grace N Growth"
                width={36}
                height={36}
                className="rounded-full object-cover"
              />
            </div>

            <div>
              <div className="text-sm font-semibold leading-none tracking-tight text-stone-900">
                Grace N Growth
              </div>
              <div className="mt-0.5 text-[10px] font-light uppercase tracking-[0.22em] text-stone-700">
                Faith-based resources
              </div>
            </div>
          </Link>

          <div className="hidden items-center gap-7 text-sm font-medium text-stone-800 md:flex">
            <Link href="/products" className="transition-colors hover:text-stone-900">
              Resources
            </Link>
            <Link href="/about" className="transition-colors hover:text-stone-900">
              About
            </Link>
            <Link href="/newsletter" className="transition-colors hover:text-stone-900">
              Newsletter
            </Link>
            <Link href="/login" className="transition-colors hover:text-stone-900">
              My Account
            </Link>
          </div>

          <Link href="/products" className="btn-primary px-5 py-2.5">
            Shop Resources
          </Link>
        </nav>
      </header>

      {/* ── HERO ── */}
      <section className="container-site grid grid-cols-1 items-center gap-16 pt-20 pb-24 lg:grid-cols-2">
        <div>
          <div className="badge-soft-blue mb-7">
            <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            Sunday School &amp; Homeschool
          </div>

          <h1 className="mb-5 text-4xl font-semibold leading-[1.08] tracking-tightest text-stone-900 md:text-5xl">
            Teaching little hearts
            <br />
            <span className="font-light italic text-blue-500">to know God</span>
          </h1>

          <p className="body-copy mb-9 max-w-md">
            Printable worksheets, scripture cards, and crafts for teachers and
            homeschool moms who want every Bible lesson to be meaningful —
            without hours of prep.
          </p>

          <div className="mb-10 flex flex-wrap gap-3">
            <Link href="/products" className="btn-primary px-7 py-3.5">
              Browse All Resources
            </Link>
            <Link href="#free-resource" className="btn-secondary">
              Get something free →
            </Link>
          </div>

          <div className="flex items-center gap-6 border-t border-stone-300 pt-7">
            {[
              { stat: "4,000+", label: "Teachers served" },
              { stat: "100+", label: "Resources" },
              { stat: "Instant", label: "PDF download" },
            ].map(({ stat, label }, i) => (
              <div key={label} className="flex items-center gap-6">
                {i > 0 && <div className="h-6 w-px bg-stone-300" />}
                <div>
                  <div className="text-xl font-bold tracking-tight text-stone-900">
                    {stat}
                  </div>
                  <div className="mt-0.5 text-xs font-light text-stone-700">
                    {label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hero grid — powered by real featured products */}
        <HeroGrid products={featuredProducts} />
      </section>

      {/* ── TRUST STRIP ── */}
      <div className="border-y border-stone-300 bg-stone-200 py-5">
        <div className="container-site flex flex-wrap items-center justify-between gap-6">
          {[
            { icon: "⭐", text: "Faith-based, teacher-tested" },
            { icon: "📄", text: "Print-ready PDF files" },
            { icon: "⚡", text: "Instant download after purchase" },
            { icon: "✅", text: "Lifetime re-download access" },
            { icon: "🔒", text: "Secure checkout via Stripe" },
          ].map(({ icon, text }, i) => (
            <div key={text} className="flex items-center gap-3">
              {i > 0 && <div className="hidden h-5 w-px bg-stone-300 sm:block" />}
              <div className="flex items-center gap-2.5 text-xs font-light text-stone-800">
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-stone-300 bg-cream-100 text-sm">
                  {icon}
                </div>
                {text}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── LEAD MAGNET ── */}
      <section id="free-resource" className="container-site py-20">
        <div className="relative grid grid-cols-1 items-center gap-12 overflow-hidden rounded-3xl border border-blue-300 bg-blue-100 p-12 md:grid-cols-[auto_1fr]">
          <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 bg-hero-glow" />

          <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-blue-300 bg-cream-100 shadow-soft">
            <span className="text-4xl">📖</span>
            <span className="px-2 text-center text-[10px] font-semibold uppercase tracking-wider text-blue-500">
              Free Starter Kit
            </span>
            <span className="text-[10px] font-bold text-green-500">$0</span>
          </div>

          <div>
            <div className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-blue-500">
              ✦ Free Resource
            </div>

            <h2 className="mb-3 text-3xl font-semibold tracking-tight text-stone-900">
              Your free{" "}
              <em className="font-light italic">Lesson Starter Kit</em>
            </h2>

            <p className="mb-6 max-w-lg text-sm font-light leading-relaxed text-stone-800">
              5 ready-to-use Sunday school lesson outlines, a classroom schedule
              template, and a list of the 20 most-asked Bible questions from
              kids — all free, delivered to your inbox.
            </p>

            {/* Wired to /api/beehiiv → lib/beehiiv.ts → addSubscriber() */}
            <EmailForm />

            <p className="mt-3 text-xs font-light text-stone-700">
              No spam, ever. Unsubscribe anytime.
            </p>
          </div>
        </div>
      </section>

      {/* ── FEATURED PRODUCTS ── */}
      {featuredProducts.length > 0 && (
        <section className="container-site pb-24">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <div className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-green-500">
                Our resources
              </div>
              <h2 className="section-title">
                Ready to print,{" "}
                <em className="font-light italic text-stone-800">
                  ready to teach
                </em>
              </h2>
            </div>

            <Link
              href="/products"
              className="flex items-center gap-1.5 border-b border-stone-300 pb-0.5 text-sm font-medium text-stone-800 transition-colors hover:text-stone-900"
            >
              View all resources
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none">
                <path
                  d="M4 10H16M12 6L16 10L12 14"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>

          {/* Cards powered by real product data — no hardcoded products */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* ── HOW IT WORKS ── */}
      <section className="border-y border-stone-300 bg-stone-200 px-6 py-24 md:px-8">
        <div className="container-site">
          <div className="mb-14 text-center">
            <div className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-green-500">
              Simple process
            </div>
            <h2 className="section-title">
              From purchase to teaching{" "}
              <em className="font-light italic text-stone-800">in minutes</em>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
            {[
              {
                emoji: "🛒",
                step: "01",
                title: "Choose your resource",
                desc: "Browse our library of worksheets, crafts, and cards. Every listing shows exactly what's included before you buy.",
              },
              {
                emoji: "⬇️",
                step: "02",
                title: "Download instantly",
                desc: "After checkout you get immediate, permanent access. Download your PDF and print as many copies as you need — forever.",
              },
              {
                emoji: "✏️",
                step: "03",
                title: "Teach with confidence",
                desc: "Walk into your classroom or home school day fully prepared. Your students will feel the difference when you're ready.",
              },
            ].map(({ emoji, step, title, desc }) => (
              <div key={step} className="text-center">
                <div className="mx-auto mb-5 flex h-11 w-11 items-center justify-center rounded-full border border-stone-300 bg-cream-100 text-lg shadow-soft">
                  {emoji}
                </div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
                  Step {step}
                </div>
                <h3 className="mb-2 text-sm font-semibold tracking-tight text-stone-900">
                  {title}
                </h3>
                <p className="mx-auto max-w-xs text-sm font-light leading-relaxed text-stone-800">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── VALUE PROPS ── */}
      <section className="container-site grid grid-cols-1 items-center gap-16 py-24 lg:grid-cols-2">
        <div>
          <h2 className="mb-5 text-4xl font-semibold leading-tight tracking-tight text-stone-900">
            Made by a teacher,
            <br />
            <em className="font-light italic text-stone-800">for teachers</em>
          </h2>

          <p className="mb-9 max-w-md text-sm font-light leading-relaxed text-stone-800">
            Every resource in the Grace N Growth library is designed with the
            real classroom in mind — practical, printable, and ready to use
            without modification.
          </p>

          <div className="flex flex-col gap-5">
            {[
              {
                icon: "📐",
                title: "Print-ready every time",
                desc: "All files are formatted for standard letter-size paper. No resizing, no reformatting — just print and teach.",
                bg: "border-blue-300 bg-blue-100",
              },
              {
                icon: "♾️",
                title: "Print as many as you need",
                desc: "Your purchase covers your whole classroom. Print one copy or one hundred — no per-student fees.",
                bg: "border-green-300 bg-green-100",
              },
              {
                icon: "🔒",
                title: "Always in your account",
                desc: "Need it again next year? Every purchase lives in your account dashboard, permanently.",
                bg: "border-stone-300 bg-cream-200",
              },
            ].map(({ icon, title, desc, bg }) => (
              <div key={title} className="flex items-start gap-4">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm ${bg}`}
                >
                  {icon}
                </div>
                <div>
                  <div className="mb-1 text-sm font-semibold text-stone-900">
                    {title}
                  </div>
                  <div className="text-xs font-light leading-relaxed text-stone-800">
                    {desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-green-300 bg-green-100 p-9">
          <div className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-green-500">
            What's always included
          </div>

          <div className="flex flex-col gap-4">
            {[
              {
                icon: "📄",
                title: "High-resolution PDF",
                sub: "Prints sharp at any size",
                bg: "border-blue-300 bg-blue-100",
              },
              {
                icon: "📥",
                title: "Instant delivery",
                sub: "Access right after checkout",
                bg: "border-green-300 bg-green-100",
              },
              {
                icon: "🔄",
                title: "Re-download anytime",
                sub: "From your account dashboard",
                bg: "border-stone-300 bg-cream-200",
              },
              {
                icon: "✅",
                title: "Updated files included",
                sub: "Get the latest version free",
                bg: "border-blue-300 bg-blue-100",
              },
            ].map(({ icon, title, sub, bg }) => (
              <div
                key={title}
                className="flex items-center gap-4 rounded-xl border border-stone-300 bg-cream-100 px-4 py-4 shadow-soft"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-base ${bg}`}
                >
                  {icon}
                </div>

                <div className="flex-1">
                  <div className="text-sm font-semibold text-stone-900">
                    {title}
                  </div>
                  <div className="text-xs font-light text-stone-700">{sub}</div>
                </div>

                <div className="rounded-full border border-green-300 bg-green-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-green-500">
                  Always
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOOTER CTA ── */}
      <section className="container-site pb-24">
        <div className="relative grid grid-cols-1 items-center gap-12 overflow-hidden rounded-3xl bg-stone-900 p-14 lg:grid-cols-[1fr_auto]">
          <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 bg-footer-blue-glow" />
          <div className="pointer-events-none absolute bottom-0 left-1/3 h-56 w-56 bg-footer-green-glow" />

          <div className="relative">
            <div className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-blue-300">
              ✦ Join the community
            </div>

            <h2 className="mb-3 text-4xl font-semibold leading-tight tracking-tight text-cream-100">
              Free ideas for your
              <br />
              <em className="font-light italic text-blue-300">
                classroom &amp; home
              </em>
            </h2>

            <p className="max-w-md text-sm font-light leading-relaxed text-stone-500">
              Get free printables, lesson ideas, and early access to new
              resources — sent to teachers and homeschool moms who want to teach
              with confidence.
            </p>
          </div>

          <div className="relative flex min-w-[280px] flex-col gap-3">
            {/* Dark variant — same /api/beehiiv route */}
            <EmailForm dark={true} buttonText="Join for free" />
            <p className="text-xs font-light text-stone-500">
              No spam. Unsubscribe anytime.
            </p>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-stone-300 bg-stone-200 py-14">
        <div className="container-site">
          <div className="mb-10 grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="h-8 w-8 overflow-hidden rounded-full border border-stone-300">
                  <Image
                    src="/logo.png"
                    alt="Grace N Growth"
                    width={32}
                    height={32}
                    className="object-cover"
                  />
                </div>
                <span className="text-sm font-semibold text-stone-900">
                  Grace N Growth
                </span>
              </div>

              <p className="max-w-xs text-xs font-light leading-relaxed text-stone-700">
                Faith-based printable resources for Sunday school teachers and
                homeschool moms who want to teach with confidence and joy.
              </p>
            </div>

            {[
              {
                title: "Resources",
                links: [
                  ["All Resources", "/products"],
                  ["Sunday School", "/products?cat=sunday-school"],
                  ["Homeschool", "/products?cat=homeschool"],
                  ["Newsletter", "/newsletter"],
                ],
              },
              {
                title: "Account",
                links: [
                  ["Login", "/login"],
                  ["My Downloads", "/dashboard/downloads"],
                  ["My Orders", "/dashboard/orders"],
                  ["Account Settings", "/dashboard/settings"],
                ],
              },
            ].map(({ title, links }) => (
              <div key={title}>
                <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900">
                  {title}
                </div>

                <ul className="flex flex-col gap-2.5">
                  {links.map(([label, href]) => (
                    <li key={label}>
                      <Link
                        href={href}
                        className="text-xs font-light text-stone-700 transition-colors hover:text-stone-900"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-stone-300 pt-7 text-xs font-light text-stone-700 md:flex-row">
            <span>
              © {new Date().getFullYear()} Grace N Growth. All rights reserved.
            </span>

            <div className="flex gap-5">
              <Link href="/privacy" className="transition-colors hover:text-stone-900">
                Privacy Policy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-stone-900">
                Terms of Use
              </Link>
              <Link href="/about" className="transition-colors hover:text-stone-900">
                About
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
