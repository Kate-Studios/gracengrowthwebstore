// ============================================
// data/products.ts
// Your product catalog
// Edit this file to add/update products
// filePath must match the exact path in Firebase Storage
// ============================================

import { Product } from "@/types";

export const products: Product[] = [
  {
    id: "oklahoma-land-checklist",
    slug: "oklahoma-land-checklist",
    title: "Oklahoma Land Deal Checklist",
    description:
      "Everything you need to evaluate a land deal in Oklahoma. Used by investors to avoid costly mistakes before closing.",
    price: 1900,                          // $19.00
    filePath: "products/oklahoma-land-checklist.pdf",
    fileSize: "1.2 MB",
    version: "1.0",
    type: "digital",
    status: "active",
    active: true,
    updatedAt: "2025-01-01",
    image: "/images/oklahoma-land-checklist.jpg",
    featured: true,
  },
  // Add more products below this line
  // {
  //   id: "your-product-id",
  //   slug: "your-product-slug",
  //   title: "Your Product Title",
  //   description: "...",
  //   price: 2900,           // $29.00
  //   filePath: "products/your-file.pdf",
  //   fileSize: "2.1 MB",
  //   version: "1.0",
  //   type: "digital",
  //   status: "active",
  //   active: true,
  //   updatedAt: "2025-01-01",
  //   image: "/images/your-product.jpg",
  //   featured: false,
  // },
];

// Helper: get a single product by slug
export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug && p.active);
}

// Helper: get a single product by ID
export function getProductById(id: string): Product | undefined {
  return products.find((p) => p.id === id && p.active);
}

// Helper: get all featured products for homepage
export function getFeaturedProducts(): Product[] {
  return products.filter((p) => p.featured && p.active);
}

// Helper: get all active products for listing page
export function getActiveProducts(): Product[] {
  return products.filter((p) => p.active);
}