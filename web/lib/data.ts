import { cacheLife, cacheTag } from "next/cache";
import { catalogApi } from "@/lib/api";
import type { Category, Page, Product } from "@/lib/types";

export async function getProducts(
  params: {
    category?: string;
    search?: string;
    cursor?: number;
    limit?: number;
  } = {},
): Promise<Page<Product>> {
  const query = new URLSearchParams({ limit: String(params.limit ?? 20) });
  if (params.category) query.set("category", params.category);
  if (params.cursor) query.set("cursor", String(params.cursor));
  return catalogApi(`/api/v1/products?${query}`);
}

export async function getProduct(slug: string): Promise<Product> {
  return catalogApi(`/api/v1/products/${encodeURIComponent(slug)}`);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return catalogApi("/api/v1/categories");
}
