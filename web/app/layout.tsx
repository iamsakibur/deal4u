import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { CartProvider } from "@/features/cart/components/cart-provider";
import { Footer } from "@/components/layout/footer";
import { Header, HeaderFallback } from "@/components/layout/header";

export const metadata: Metadata = {
  title: {
    default: "Deal4u — Great deals, everyday",
    template: "%s | Deal4u",
  },
  description: "Shop everyday essentials and discover great deals at Deal4u.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      data-scroll-behavior="smooth"
      lang="en"
      className="min-w-[320px] scroll-smooth [scroll-padding-top:88px]"
    >
      <body className="flex min-h-screen flex-col bg-page font-sans text-[15px] leading-[1.55] text-ink antialiased">
        <a
          className="fixed left-2.5 top-2.5 z-[100] -translate-y-[160%] rounded-[10px] bg-ink px-4 py-[11px] font-bold text-white focus:translate-y-0"
          href="#main-content"
        >
          Skip to content
        </a>
        <CartProvider>
          <Suspense fallback={<HeaderFallback />}>
            <Header />
          </Suspense>
          <main className="flex-1" id="main-content" tabIndex={-1}>
            {children}
          </main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
