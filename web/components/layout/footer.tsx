import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <Container className="flex flex-wrap items-center justify-between gap-7 py-8 max-sm:items-start max-sm:flex-col">
        <div>
          <Link className="shrink-0 whitespace-nowrap text-[28px] font-black leading-none tracking-[-1.7px] text-ink" href="/">
            deal4u<span className="text-accent">.</span>
          </Link>
          <p className="mt-3 text-sm text-muted">Everyday essentials. Better deals.</p>
        </div>
        <nav
          className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium text-muted [&_a:hover]:text-brand"
          aria-label="Footer navigation"
        >
          <Link href="/products">Shop</Link>
          <Link href="/account">My account</Link>
          <Link href="/cart">Cart</Link>
        </nav>
        <small className="text-xs text-muted">
          ©{" "}
          <Suspense fallback={<span aria-hidden="true">----</span>}>
            <CopyrightYear />
          </Suspense>{" "}
          Deal4u
        </small>
      </Container>
    </footer>
  );
}

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
