import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { CreateProductForm } from "@/features/admin/components/create-product-form";

export default function NewProduct() {
  return (
    <div className="grid min-w-0 gap-5">
      <h1 className="m-0 text-[clamp(30px,3.3vw,40px)] leading-[1.15] font-[830] tracking-[-1.7px] [text-wrap:balance]">Add product</h1>
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-[16px] border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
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
