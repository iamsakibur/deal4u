import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container page">
      <div className="empty">
        <p className="eyebrow">404 · Page not found</p>
        <h1>We can’t find that page</h1>
        <p>The page you are looking for does not exist or may have moved.</p>
        <Link className="button button-primary" href="/">
          Back home
        </Link>
      </div>
    </div>
  );
}
