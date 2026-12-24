import { Suspense } from "react";
import { getProducts } from "@/lib/data";
import { ProductGrid } from "@/components/product-grid";

type CategoryPageProps = { params: Promise<{ slug: string }> };

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <Suspense
      fallback={
        <div className="container page loading-state" role="status" aria-live="polite">
          Loading category…
        </div>
      }
    >
      <CategoryResults params={params} />
    </Suspense>
  );
}

async function CategoryResults({ params }: CategoryPageProps) {
  const { slug } = await params;
  const page = await getProducts({ category: slug, limit: 40 });

  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Category collection</p>
          <h1 className="page-title">{slug.replaceAll("-", " ")}</h1>
        </div>
      </div>
      <ProductGrid items={page.items} />
    </div>
  );
}
