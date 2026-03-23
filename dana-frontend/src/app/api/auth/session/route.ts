import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_ACCESS,
  SESSION_COOKIE_ACCESS_CLIENT,
  SESSION_COOKIE_BUSINESS,
  SESSION_MAX_AGE_SEC,
} from "@/lib/auth/constants";

const MAX_TOKEN_LEN = 16_384;

function sessionCookieBase(): {
  httpOnly: boolean;
  sameSite: "lax";
  path: string;
  maxAge: number;
  secure: boolean;
  domain?: string;
} {
  const base = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
    secure: process.env.NODE_ENV === "production",
  };
  const domain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN?.trim();
  if (domain) {
    return { ...base, domain };
  }
  return base;
}

/**
 * Persists session in HttpOnly cookies so middleware can enforce auth on navigations.
 * The client still keeps the token in localStorage for Bearer calls to the API.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { accessToken, businessId } = body as Record<string, unknown>;
  if (typeof accessToken !== "string" || accessToken.length === 0) {
    return NextResponse.json({ error: "Missing accessToken" }, { status: 400 });
  }
  if (accessToken.length > MAX_TOKEN_LEN) {
    return NextResponse.json({ error: "Token too large" }, { status: 400 });
  }
  const bid =
    typeof businessId === "string" && businessId.length > 0 ? businessId : "";

  const jar = await cookies();
  const base = sessionCookieBase();
  jar.set(SESSION_COOKIE_ACCESS, accessToken, base);
  jar.set(SESSION_COOKIE_BUSINESS, bid, { ...base, maxAge: SESSION_MAX_AGE_SEC });

  if (base.domain) {
    jar.set(SESSION_COOKIE_ACCESS_CLIENT, accessToken, {
      ...base,
      httpOnly: false,
      maxAge: SESSION_MAX_AGE_SEC,
    });
  }

  return NextResponse.json({ ok: true });
}
