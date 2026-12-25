import { Container } from "@/components/ui/container";

export default function Loading() {
  return (
    <Container className="min-h-[60vh] py-11">
      <div className="animate-pulse text-sm text-muted" role="status" aria-live="polite">
        Loading Deal4u…
      </div>
    </Container>
  );
}
