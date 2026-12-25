import Link from "next/link";
import { Container } from "@/components/ui/container";
import { CartCount } from "@/features/cart/components/header-cart";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { getCurrentUser } from "@/lib/session";

const brandClass =
  "shrink-0 whitespace-nowrap text-[28px] font-black leading-none tracking-[-1.7px] text-ink max-sm:text-[25px]";
const navLinkClass =
  "inline-flex min-h-[42px] shrink-0 items-center whitespace-nowrap hover:text-brand max-sm:min-h-[38px]";
const navClass =
  "flex items-center justify-end gap-[clamp(12px,2vw,26px)] text-sm font-semibold text-[#36493d] max-sm:min-w-0 max-sm:flex-[0_1_auto] max-sm:justify-start max-sm:gap-[14px] max-sm:overflow-x-auto max-sm:py-0.5 max-sm:text-xs scrollbar-none [&::-webkit-scrollbar]:hidden [-webkit-overflow-scrolling:touch]";

export async function Header() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-20 border-b border-[#e7ece7] bg-white/93 shadow-[0_8px_28px_#172a2006] backdrop-blur-[14px]">
      <Container className="flex min-h-18.5 items-center justify-between gap-6 max-sm:min-h-0 max-sm:gap-3 max-sm:py-2.5">
        <Link className={brandClass} href="/">
          deal4u<span className="text-accent">.</span>
        </Link>
        <nav className={navClass} aria-label="Main navigation">
          <Link className={navLinkClass} href="/products">
            Shop
          </Link>
          <Link className={navLinkClass} href="/cart">
            Cart <CartCount />
          </Link>
          {user ? (
            <>
              <Link className={navLinkClass} href={user.role === "admin" ? "/admin" : "/account"}>
                {user.role === "admin" ? "Admin" : "Account"}
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link className={navLinkClass} href="/login">
                Login
              </Link>
              <Link
                className="inline-flex min-h-10.5 shrink-0 items-center justify-center rounded-full bg-brand px-4 py-2.5 font-bold text-white shadow-[0_5px_15px_#176b4524] hover:bg-brand-dark hover:text-white max-sm:min-h-9.5 max-sm:px-2.75 max-sm:py-1.75"
                href="/register"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </Container>
    </header>
  );
}

export function HeaderFallback() {
  return (
    <header className="sticky top-0 z-20 border-b border-[#e7ece7] bg-white/93 shadow-[0_8px_28px_#172a2006] backdrop-blur-[14px]">
      <Container className="flex min-h-18.5 items-center justify-between gap-6 max-sm:min-h-0 max-sm:gap-3 max-sm:py-2.5">
        <Link className={brandClass} href="/">
          deal4u<span className="text-accent">.</span>
        </Link>
        <nav className={navClass} aria-label="Main navigation">
          <Link className={navLinkClass} href="/products">
            Shop
          </Link>
          <Link className={navLinkClass} href="/cart">
            Cart
          </Link>
          <span
            className="inline-flex min-h-10.5 shrink-0 items-center justify-center rounded-full bg-brand px-4 py-2.5 font-bold text-white max-sm:min-h-9.5 max-sm:px-2.75 max-sm:py-1.75"
            aria-hidden="true"
          >
            ...
          </span>
        </nav>
      </Container>
    </header>
  );
}
