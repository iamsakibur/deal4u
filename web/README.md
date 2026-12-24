# Deal4u frontend

Next.js 16.5.3 App Router frontend for the Deal4u Go API. No `src/` directory.

## Setup

1. Copy `.env.example` to `.env.local` and set `API_BASE_URL` to the Go server address.
2. `pnpm install`
3. `pnpm dev`

Production build: `pnpm build` then `pnpm start`.

## Architecture

- Server Components by default; Client Components only for cart persistence and interactive forms.
- Server Actions call the Go API. The Go `deal4u_session` cookie is stored as an HttpOnly cookie by Next and forwarded server-to-server.
- Public product/category reads use `use cache`, `cacheLife`, and tags. Authenticated and admin reads are not shared-cached.
- Cache Components and Partial Prefetching are enabled in `next.config.ts`.

## Backend API contract used

Public: `GET /api/v1/products?limit=20&cursor=...&category=...`, `GET /api/v1/products/{slug}`, `GET /api/v1/categories`.
Auth: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/me`.
Orders: `POST /api/v1/orders` with `{items:[{product_id,quantity}],shipping_address:{full_name,phone,address,city},payment_method:"cod"|"online"}`. Online payment: `POST /api/v1/orders/{orderID}/payment`, response includes `payment_url`.
Admin endpoints are implemented against the current server ZIP route definitions.

## Known backend limitation

The current Go API snapshot has no customer order-history/list endpoint, so the account page does not fabricate one. Add a protected `GET /api/v1/me/orders` endpoint before enabling customer order history. The current payment failure/cancel callbacks also acknowledge the callback without a frontend-readable status endpoint; payment state remains authoritative in Go.

## Important

This archive is a frontend source project, not a tested production deployment. Install dependencies and run `pnpm typecheck` and `pnpm build` locally; then verify API CORS/network reachability and the SSLCommerz callback URLs in your backend environment. Do not commit `.env.local`.
