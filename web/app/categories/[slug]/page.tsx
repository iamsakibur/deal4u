import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { getProducts } from "@/features/catalog/data";
import { ProductGrid } from "@/features/catalog/components/product-grid";

type CategoryPageProps = { params: Promise<{ slug: string }> };

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <Suspense
      fallback={
        <Container className="animate-pulse py-11 text-sm text-muted" role="status" aria-live="polite">
          Loading category…
        </Container>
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
    <Container className="min-h-[60vh] pt-11 pb-[76px] max-sm:pt-[34px] max-sm:pb-[58px]">
      <div className="mb-[30px] flex items-end justify-between gap-5 border-b border-line pb-[18px] max-sm:mb-5 max-sm:items-start max-sm:flex-col">
        <div>
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.14em] text-brand uppercase">
            Category collection
          </p>
          <h1 className="m-0 text-[clamp(30px,3.3vw,40px)] leading-[1.15] font-extrabold tracking-[-1.7px] text-balance">
            {slug.replaceAll("-", " ")}
          </h1>
        </div>
      </div>
      <ProductGrid items={page.items} />
    </Container>
  );
}
