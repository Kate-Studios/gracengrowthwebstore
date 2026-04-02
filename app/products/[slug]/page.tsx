import { products } from "@/data/products";
import { notFound } from "next/navigation";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = products.find((p) => p.slug === slug);

  if (!product) return notFound();

  return (
    <main className="min-h-screen px-6 py-16">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-2">
        <div className="rounded-[2rem] border border-black/5 bg-white p-6 shadow-sm">
          <div className="flex min-h-[520px] items-center justify-center rounded-[1.5rem] bg-gray-50">
            <p className="text-sm text-gray-400">Product preview image or PDF mockup</p>
          </div>
        </div>

        <div className="flex flex-col justify-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">
            Digital Product
          </p>

          <h1 className="mb-4 text-4xl font-semibold tracking-tight md:text-5xl">
            {product.title}
          </h1>

          <p className="mb-6 text-lg leading-8 text-gray-600">
            {product.description}
          </p>

          <p className="mb-8 text-3xl font-semibold">
            ${(product.price / 100).toFixed(2)}
          </p>

          <button className="mb-8 w-full rounded-full bg-black px-6 py-4 text-lg font-medium text-white transition hover:opacity-90 md:w-auto">
            Buy Now
          </button>

          <div className="space-y-4 rounded-[1.5rem] border border-black/5 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">What you’ll get</h2>
            <ul className="space-y-3 text-sm leading-7 text-gray-600">
              <li>✔ Instant digital access after purchase</li>
              <li>✔ Clear, easy-to-use format</li>
              <li>✔ Designed for practical everyday use</li>
              <li>✔ Reusable whenever you need it</li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}