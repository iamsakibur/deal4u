import Link from "next/link";
import { Suspense } from "react";
import { getCategories, getProducts } from "@/lib/data";
import { ProductGrid } from "@/components/product-grid";

export default function Home() {
  return (
    <div className="container">
      <section className="hero">
        <span className="eyebrow">Welcome to Deal4u</span>
        <h1>
          Good finds.
          <br />
          Better everyday.
        </h1>
        <p>Discover useful products, everyday essentials and deals picked for you.</p>
        <Link className="button" href="/products">
          Explore products
        </Link>
      </section>
      <Suspense fallback={<CategoriesFallback />}>
        <HomeCategories />
      </Suspense>
      <Suspense fallback={<ProductsFallback />}>
        <HomeProducts />
      </Suspense>
    </div>
  );
}

async function HomeCategories() {
  const categories = await getCategories();

  return (
    <section className="section">
      <div className="section-head">
        <h2>Shop by category</h2>
        <Link href="/categories">View all →</Link>
      </div>
      {categories.length ? (
        <div className="category-pills">
          {categories.map((category) => (
            <Link
              className="pill"
              href={`/categories/${category.slug}`}
              key={category.id}
            >
              {category.name}
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted">
          Categories are being added.{" "}
          <Link href="/products">Browse all products</Link> meanwhile.
        </p>
      )}
    </section>
  );
}

async function HomeProducts() {
  const page = await getProducts({ limit: 8 });

  return (
    <section className="section">
      <div className="section-head">
        <h2>Popular picks</h2>
        <Link href="/products">View all products →</Link>
      </div>
      <ProductGrid items={page.items} />
    </section>
  );
}

function CategoriesFallback() {
  return (
    <section className="section">
      <div className="section-head">
        <h2>Shop by category</h2>
        <Link href="/categories">View all →</Link>
      </div>
      <p className="loading-state" role="status" aria-live="polite">
        Loading categories…
      </p>
    </section>
  );
}

function ProductsFallback() {
  return (
    <section className="section">
      <div className="section-head">
        <h2>Popular picks</h2>
        <Link href="/products">View all products →</Link>
      </div>
      <p className="loading-state" role="status" aria-live="polite">
        Loading products…
      </p>
    </section>
  );
}
