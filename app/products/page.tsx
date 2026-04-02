import { products } from "@/data/products";

export default function ProductsPage() {
  return (
    <main className="min-h-screen px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">
            Shop
          </p>
          <h1 className="mb-4 text-4xl font-semibold tracking-tight">Products</h1>
          <p className="text-lg leading-8 text-gray-600">
            Simple, practical digital resources designed to be useful from day one.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="group overflow-hidden rounded-[1.75rem] border border-black/5 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex h-56 items-center justify-center bg-gray-50">
                <p className="text-sm text-gray-400">Preview image</p>
              </div>

              <div className="p-6">
                <h2 className="mb-2 text-2xl font-semibold tracking-tight">
                  {product.title}
                </h2>

                <p className="mb-5 min-h-[72px] text-sm leading-7 text-gray-600">
                  {product.description}
                </p>

                <div className="flex items-center justify-between">
                  <p className="text-xl font-semibold">
                    ${(product.price / 100).toFixed(2)}
                  </p>

                  <a
                    href={`/products/${product.slug}`}
                    className="rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white"
                  >
                    View
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}