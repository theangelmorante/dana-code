/** HttpOnly cookies — used by middleware; must stay in sync with route handlers. */
export const SESSION_COOKIE_ACCESS = "dana_access_token";
export const SESSION_COOKIE_BUSINESS = "dana_business_id";
/** No HttpOnly: solo se usa si `NEXT_PUBLIC_COOKIE_DOMAIN` está definido (subdominios *.localhost). */
export const SESSION_COOKIE_ACCESS_CLIENT = "dana_access_client";

/** Match backend JWT expiry (see dana-backend auth.service). */
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24;

const PUBLIC_PREFIXES = [
  "/login",
  "/register",
  "/api/auth/session",
  "/api/auth/logout",
] as const;

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
