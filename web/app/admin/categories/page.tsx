import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { CreateCategoryForm } from "@/components/create-category-form";
import { CategoryActiveControl } from "@/components/category-active-control";

export default function AdminCategories() {
  return (
    <div className="admin-content">
      <h1 className="page-title">Categories</h1>
      <CreateCategoryForm />
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
            Loading categories…
          </p>
        }
      >
        <CategoryRows />
      </Suspense>
    </div>
  );
}

async function CategoryRows() {
  const rows = await api<Category[]>("/api/v1/admin/categories", {}, true);

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Slug</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((category) => (
              <tr key={category.id}>
                <td>{category.id}</td>
                <td>{category.name}</td>
                <td>{category.slug}</td>
                <td>{category.is_active ? "Active" : "Inactive"}</td>
                <td>
                  <CategoryActiveControl
                    id={category.id}
                    active={!!category.is_active}
                  />
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="table-empty" colSpan={5}>
                No categories yet. Add one above to organize products.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
