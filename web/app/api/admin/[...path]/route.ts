import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

async function proxy(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const base = process.env.API_BASE_URL;
  if (!base) {
    return NextResponse.json(
      { error: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  const { path } = await params;
  const jar = await cookies();
  const token = jar.get("deal4u_session")?.value;
  if (!token) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 },
    );
  }

  const url = new URL(
    `/api/v1/admin/${path.join("/")}${req.nextUrl.search}`,
    base,
  );
  const headers = new Headers({
    Accept: "application/json",
    Cookie: `deal4u_session=${token}`,
  });
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  const body = ["GET", "HEAD"].includes(req.method) ? undefined : await req.text();
  const upstream = await fetch(url, {
    method: req.method,
    headers,
    body,
    cache: "no-store",
    redirect: "manual",
  });
  const responseBody = await upstream.text();
  const bodylessStatus = [204, 205, 304].includes(upstream.status);

  return new NextResponse(bodylessStatus ? null : responseBody, {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("content-type") ?? "application/json",
    },
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
