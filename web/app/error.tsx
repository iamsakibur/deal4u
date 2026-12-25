"use client";

import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Container className="min-h-[60vh] py-11">
      <div className="mx-auto mt-6 max-w-[820px] rounded-[20px] border border-dashed border-[#d6e0d7] bg-gradient-to-br from-[#fbfcfa] to-[#f6f9f5] px-6 py-12 text-center text-muted" role="alert">
        <h1 className="mb-2.5 text-2xl font-extrabold text-ink">Something went wrong</h1>
        <p className="mb-5">We couldn’t load this page. Please try again.</p>
        <Button
          type="button"
          onClick={() => reset()}
        >
          Try again
        </Button>
      </div>
    </Container>
  );
}
