import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  isPublicPath,
  SESSION_COOKIE_ACCESS,
} from "@/lib/auth/constants";
import { getTenantSlugFromHostname } from "@/lib/tenant-host";

/**
 * Next.js 16+ proxy (replaces middleware): runs before render, enforces session cookie
 * on navigations. Public routes live in `lib/auth/constants.ts`.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    const token = request.cookies.get(SESSION_COOKIE_ACCESS)?.value;
    if (
      token &&
      (pathname.startsWith("/login") || pathname.startsWith("/register"))
    ) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (!request.cookies.get(SESSION_COOKIE_ACCESS)?.value) {
    const login = new URL("/login", request.url);
    login.searchParams.set("callbackUrl", pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }

  const host = request.headers.get("host") ?? "";
  const hostname = host.split(":")[0] ?? "";
  if (
    !getTenantSlugFromHostname(hostname) &&
    !pathname.startsWith("/select-tenant")
  ) {
    const next = request.nextUrl.clone();
    next.pathname = "/select-tenant";
    return NextResponse.redirect(next);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
