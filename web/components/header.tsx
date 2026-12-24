import Link from "next/link";
import { CartCount } from "@/components/header-cart";
import { getCurrentUser } from "@/lib/session";
import { LogoutButton } from "@/components/logout-button";

export async function Header() {
  const user = await getCurrentUser();

  return (
    <header className="site-header">
      <div className="container nav">
        <Link className="brand" href="/">
          deal4u<span>.</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/products">Shop</Link>
          <Link href="/categories">Categories</Link>
          <Link href="/cart">
            Cart <CartCount />
          </Link>
          {user ? (
            <>
              <Link href={user.role === "admin" ? "/admin" : "/account"}>
                {user.role === "admin" ? "Admin" : "Account"}
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login">Login</Link>
              <Link className="nav-cta" href="/register">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function HeaderFallback() {
  return (
    <header className="site-header">
      <div className="container nav">
        <Link className="brand" href="/">
          deal4u<span>.</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/products">Shop</Link>
          <Link href="/categories">Categories</Link>
          <Link href="/cart">Cart</Link>
          <span className="nav-cta" aria-hidden="true">
            ...
          </span>
        </nav>
      </div>
    </header>
  );
}
