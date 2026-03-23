import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_ACCESS,
  SESSION_COOKIE_ACCESS_CLIENT,
  SESSION_COOKIE_BUSINESS,
} from "@/lib/auth/constants";

function clearOpts(): {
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
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  };
  const domain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN?.trim();
  return domain ? { ...base, domain } : base;
}

export async function POST() {
  const jar = await cookies();
  const opts = clearOpts();
  jar.set(SESSION_COOKIE_ACCESS, "", opts);
  jar.set(SESSION_COOKIE_BUSINESS, "", opts);
  if (opts.domain) {
    jar.set(SESSION_COOKIE_ACCESS_CLIENT, "", {
      ...opts,
      httpOnly: false,
    });
  }
  return NextResponse.json({ ok: true });
}
