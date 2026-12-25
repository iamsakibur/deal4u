import Link from "next/link";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="min-h-[60vh] py-11">
      <div className="mx-auto mt-6 max-w-[820px] rounded-[20px] border border-dashed border-[#d6e0d7] bg-gradient-to-br from-[#fbfcfa] to-[#f6f9f5] px-6 py-12 text-center text-muted">
        <p className="mb-2 text-[11px] font-extrabold tracking-[0.14em] text-brand uppercase">
          404 · Page not found
        </p>
        <h1 className="mb-2.5 text-2xl font-extrabold text-ink">
          We can’t find that page
        </h1>
        <p className="mb-5">The page you are looking for does not exist or may have moved.</p>
        <Link className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand bg-brand px-[18px] py-2.5 font-bold text-white shadow-[0_6px_16px_#176b4524] transition hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330]" href="/">
          Back home
        </Link>
      </div>
    </Container>
  );
}
