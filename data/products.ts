import { Product } from "@/types";

export const products: Product[] = [
  {
    id: "oklahoma-land-checklist",
    slug: "oklahoma-land-checklist",
    title: "Oklahoma Land Deal Checklist",
    description: "The exact checklist used to evaluate raw land deals in Oklahoma. Covers zoning, water rights, access, and title issues.",
    price: 1900, // $19.00
    filePath: "products/oklahoma-land-checklist.pdf",
    status: "active",
    features: [
      "15-point due diligence checklist",
      "Zoning verification questions",
      "Water rights red flags to watch for",
      "Title search walkthrough",
      "Printable PDF format",
    ],
  },
];

// Helper: get one product by slug
export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

// Helper: get all active products
export function getActiveProducts(): Product[] {
  return products.filter((p) => p.status === "active");
}