import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { CreateProductForm } from "@/components/create-product-form";

export default function NewProduct() {
  return (
    <div className="admin-content">
      <h1 className="page-title">Add product</h1>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
            Loading categories…
          </p>
        }
      >
        <ProductForm />
      </Suspense>
    </div>
  );
}

async function ProductForm() {
  const categories = await api<Category[]>(
    "/api/v1/admin/categories",
    {},
    true,
  );
  return <CreateProductForm categories={categories} />;
}
