import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";

export type Product = {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  sku?: string;
  description: string;
  price_minor: number;
  currency: string;
  image_url: string;
  in_stock: boolean;
  stock_quantity?: number;
  status?: string;
  created_at: string;
  updated_at?: string;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  is_active?: boolean;
  created_at?: string;
};

export type Page<T> = { items: T[]; next_cursor?: number };

export type User = {
  id: number;
  name: string;
  email: string;
  role: "customer" | "admin";
  is_active: boolean;
  created_at?: string | null;
};

export type Order = {
  id: number;
  status: string;
  payment_method: "cod" | "online";
  payment_status: string;
  currency: string;
  total_minor: number;
  shipping_address: {
    full_name: string;
    phone: string;
    address: string;
    city: string;
  };
  items: {
    product_id: number;
    product_name: string;
    unit_price_minor: number;
    currency: string;
    quantity: number;
    line_total_minor: number;
  }[];
  created_at: string;
};

export type AdminOverview = {
  product_count: number;
  order_count: number;
  customer_count: number;
  pending_order_count: number;
  revenue_minor: number;
  low_stock_count: number;
  currency: string;
};

const base = process.env.API_URL?.replace(/\/+$/, "");
if (!base) throw new Error("API_URL is missing. Set it in .env.local.");

// Public catalog: cached and shared between all visitors.

export async function getProducts(
  params: {
    category?: string;
    search?: string;
    cursor?: number;
    limit?: number;
  } = {},
) {
  "use cache: remote";
  cacheTag("products");
  cacheLife("minutes");
  const query = new URLSearchParams({ limit: String(params.limit ?? 20) });
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);
  if (params.cursor) query.set("cursor", String(params.cursor));
  const res = await fetch(`${base}/api/v1/products?${query}`);
  if (!res.ok) throw new Error(`GET products: ${res.status}`);
  return (await res.json()) as Page<Product>;
}

export async function getProduct(slug: string) {
  "use cache: remote";
  cacheTag("products", `product:${slug}`);
  cacheLife("minutes");
  const res = await fetch(
    `${base}/api/v1/products/${encodeURIComponent(slug)}`,
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET products/${slug}: ${res.status}`);
  return (await res.json()) as Product;
}

export async function getCategories() {
  "use cache: remote";
  cacheTag("categories");
  cacheLife("days");
  const res = await fetch(`${base}/api/v1/categories`);
  if (!res.ok) throw new Error(`GET categories: ${res.status}`);
  return (await res.json()) as Category[];
}

// Per-user data: never cached.

export async function getOrders() {
  return api<Page<Order>>("/api/v1/orders", {}, true);
}

export async function getAdminOverview() {
  return api<AdminOverview>("/api/v1/admin/overview", {}, true);
}

// Request helper, also used by server actions.

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
  authenticated = false,
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (authenticated) {
    const jar = await cookies();
    const token = jar.get("deal4u_session")?.value;
    if (token) headers.set("Cookie", `deal4u_session=${token}`);
  }

  const response = await fetch(`${base}/${path.replace(/^\//, "")}`, {
    ...init,
    headers,
    cache: "no-store",
    redirect: "manual",
  });

  const raw = await response.text();
  let data: unknown = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  if (!response.ok) {
    const message =
      typeof data === "object" && data && "error" in data
        ? String((data as { error: unknown }).error)
        : typeof data === "string"
          ? data
          : `API request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }
  return data as T;
}