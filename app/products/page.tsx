// ============================================
// app/(public)/products/page.tsx
// Product listing page
// Shows all active products in a grid
// ============================================

import { Card } from "@/components/ui/Card";
import { getActiveProducts } from "@/data/products";

export const metadata = {
  title: "Products | Your Store",
  description: "Browse our collection of digital tools for land investors.",
};

export default function ProductsPage() {
  const products = getActiveProducts();

  return (
    <main className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">

        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">
            All Products
          </h1>
          <p className="text-gray-500 mt-2">
            {products.length} product{products.length !== 1 ? "s" : ""} available
          </p>
        </div>

        {/* Product grid */}
        {products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <Card key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <span className="text-5xl mb-4 block">📦</span>
            <h2 className="text-xl font-semibold text-gray-700">
              No products yet
            </h2>
            <p className="text-gray-400 mt-2">Check back soon.</p>
          </div>
        )}
      </div>
    </main>
  );
}
