// app/products/[slug]/page.tsx
// Product detail page
// Handles product display and Stripe checkout

"use client";

import { use, useState, type FormEvent } from "react";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { getProductBySlug } from "@/data/products";

interface Props {
  params: Promise<{ slug: string }>;
}

export default function ProductPage({ params }: Props) {
  const { slug } = use(params);
  const product = getProductBySlug(slug);

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!product || product.status !== "active") {
    notFound();
  }

  const productId = product.id;
  const price = (product.price / 100).toFixed(2);
  const isDigital = product.type === "digital";

  async function handleBuy(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId,
          email: email.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }

      if (typeof data.url !== "string" || !data.url) {
        setError("Unable to open checkout. Please try again.");
        return;
      }

      window.location.href = data.url;
    } catch {
      setError("Failed to start checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">

          {/* Product image */}
          <div className="rounded-xl overflow-hidden bg-gray-100 aspect-video flex items-center justify-center">
            {product.image ? (
              <img
                src={product.image}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm text-gray-500">
                Product preview
              </span>
            )}
          </div>

          {/* Product information */}
          <div className="flex flex-col gap-6">

            {/* Product type */}
            <span className="inline-block bg-gray-100 text-gray-700 text-xs font-medium px-3 py-1 rounded-full w-fit">
              {isDigital ? "Digital Download" : "Physical Product"}
            </span>

            {/* Title */}
            <h1 className="text-3xl font-bold text-gray-900 leading-tight">
              {product.title}
            </h1>

            {/* Description */}
            <div className="prose prose-gray max-w-none">
              <p className="text-gray-600 leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Digital product details */}
            {isDigital && (
              <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-3">
                  What&apos;s included:
                </h3>

                <ul className="space-y-2">
                  <li className="flex items-center gap-2 text-sm text-gray-700">
                    <span className="text-green-600">&#10003;</span>
                    Instant digital download
                  </li>

                  <li className="flex items-center gap-2 text-sm text-gray-700">
                    <span className="text-green-600">&#10003;</span>
                    Lifetime access to the latest version
                  </li>

                  {product.fileSize && (
                    <li className="flex items-center gap-2 text-sm text-gray-700">
                      <span className="text-green-600">&#10003;</span>
                      File size: {product.fileSize}
                    </li>
                  )}
                </ul>
              </div>
            )}

            {/* Price */}
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-gray-900">
                ${price}
              </span>

              <span className="text-gray-400 text-sm">
                one-time payment
              </span>
            </div>

            {/* Checkout form */}
            <form
              onSubmit={handleBuy}
              className="flex flex-col gap-3"
            >
              <label
                htmlFor="checkout-email"
                className="sr-only"
              >
                Email address
              </label>

              <input
                id="checkout-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email to get started"
                required
                disabled={loading}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
              />

              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={loading}
                disabled={loading || !isDigital}
              >
                {isDigital
                  ? `Buy Now - $${price}`
                  : "Coming Soon"}
              </Button>

              {error && (
                <p
                  role="alert"
                  className="text-red-600 text-sm text-center"
                >
                  {error}
                </p>
              )}

              <p className="text-gray-400 text-xs text-center">
                {isDigital
                  ? "Secure checkout via Stripe. Access after verified payment."
                  : "Physical product checkout is coming soon."}
              </p>
            </form>

          </div>
        </div>
      </div>
    </main>
  );
}