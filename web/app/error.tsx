"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container page">
      <div className="empty" role="alert">
        <h1>Something went wrong</h1>
        <p>We couldn’t load this page. Please try again.</p>
        <button
          className="button button-primary"
          type="button"
          onClick={() => reset()}
        >
          Try again
        </button>
      </div>
    </div>
  );
}
