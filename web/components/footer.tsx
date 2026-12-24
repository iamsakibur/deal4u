import Link from "next/link";
import { Suspense } from "react";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <Link className="brand" href="/">
            deal4u<span>.</span>
          </Link>
          <p>Everyday essentials. Better deals.</p>
        </div>
        <nav className="footer-links" aria-label="Footer navigation">
          <Link href="/products">Shop</Link>
          <Link href="/account">My account</Link>
          <Link href="/cart">Cart</Link>
        </nav>
        <small>
          ©{" "}
          <Suspense fallback={<span aria-hidden="true">----</span>}>
            <CopyrightYear />
          </Suspense>{" "}
          Deal4u
        </small>
      </div>
    </footer>
  );
}

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
