// ============================================
// components/ui/Card.tsx
// Reusable product card component
// Used on homepage featured products + product listing
// ============================================

import Link from "next/link";
import { Product } from "@/types";
import { Button } from "./Button";

interface CardProps {
  product: Product;
}

export function Card({ product }: CardProps) {
  const price = (product.price / 100).toFixed(2);

  return (
    <div className="group flex flex-col bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow duration-200">
      {/* Product image */}
      <div className="relative aspect-video bg-gray-100 overflow-hidden">
        {product.image ? (
          <img
            src={product.image}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-4xl">📄</span>
          </div>
        )}
        {/* Digital badge */}
        <span className="absolute top-3 left-3 bg-black text-white text-xs font-medium px-2 py-1 rounded-full">
          {product.type === "digital" ? "Digital" : "Physical"}
        </span>
      </div>

      {/* Product info */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <h3 className="font-semibold text-gray-900 text-lg leading-snug">
          {product.title}
        </h3>
        <p className="text-gray-500 text-sm line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="flex items-center justify-between mt-2">
          <span className="text-2xl font-bold text-gray-900">${price}</span>
          <Link href={`/products/${product.slug}`}>
            <Button variant="primary" size="sm">
              View Product
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
