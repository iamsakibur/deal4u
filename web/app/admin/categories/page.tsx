import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { CreateCategoryForm } from "@/features/admin/components/create-category-form";
import { CategoryActiveControl } from "@/features/admin/components/category-active-control";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";

export default function AdminCategories() {
  return (
    <div className="grid min-w-0 gap-5">
      <AdminPageHeader
        title="Categories"
        description="Keep your catalog organized so customers can quickly find what they need."
      />
      <section className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
        <div>
          <h2 className="m-0 text-base font-extrabold text-ink">
            Add a category
          </h2>
          <p className="mb-0 mt-1 text-sm text-muted">
            Choose a clear name and URL-friendly slug.
          </p>
        </div>
        <CreateCategoryForm />
      </section>
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-2xl border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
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
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      {rows.length ? (
        <>
          <div className="hidden overflow-x-auto min-[801px]:block">
            <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
              <thead className="bg-paper">
                <tr>
                  {["Category", "Slug", "Status", "Action"].map((label) => (
                    <th
                      className="border-b border-line px-4 py-3.5 text-[11px] font-extrabold tracking-[0.07em] text-[#59675e] uppercase"
                      key={label}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((category) => (
                  <tr className="transition-colors hover:bg-[#fbfcfa]" key={category.id}>
                    <td className="px-4 py-3.5 font-bold text-ink">
                      {category.name}
                    </td>
                    <td className="px-4 py-3.5 text-muted">{category.slug}</td>
                    <td className="px-4 py-3.5">
                      <CategoryBadge active={!!category.is_active} />
                    </td>
                    <td className="px-4 py-3.5">
                      <CategoryActiveControl
                        id={category.id}
                        active={!!category.is_active}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 p-3 min-[801px]:hidden">
            {rows.map((category) => (
              <article
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4"
                key={category.id}
              >
                <div className="min-w-0">
                  <p className="m-0 break-words font-bold text-ink">
                    {category.name}
                  </p>
                  <p className="mb-0 mt-1 break-all text-xs text-muted">
                    /{category.slug}
                  </p>
                  <div className="mt-2">
                    <CategoryBadge active={!!category.is_active} />
                  </div>
                </div>
                <CategoryActiveControl
                  id={category.id}
                  active={!!category.is_active}
                />
              </article>
            ))}
          </div>
        </>
      ) : (
        <p className="m-0 px-5 py-10 text-center text-sm text-muted">
          No categories yet. Add one above to organize products.
        </p>
      )}
    </div>
  );
}

function CategoryBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-[11px] font-bold ${
        active ? "bg-brand-soft text-brand" : "bg-[#f1f2ef] text-[#667168]"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}
