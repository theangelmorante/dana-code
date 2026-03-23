import {
  HEADER_BUSINESS_ID,
  HEADER_STORE_ID,
  HEADER_STORE_SCOPE,
  HEADER_TENANT_SLUG,
  STORE_SCOPE_ALL,
} from "@dana/shared";
import {
  getStoreScopeAll,
  getStoredBusinessId,
  getStoredStoreId,
} from "@/lib/session";
import { getTenantSlugFromHostname } from "@/lib/tenant-host";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:3001";

export type ApiFetchOptions = RequestInit & {
  accessToken?: string | null;
  businessId?: string | null;
  /** No enviar cabeceras de tienda (p. ej. login). */
  skipStoreHeaders?: boolean;
  /** No enviar `x-tenant-slug` (casi nunca necesario). */
  skipTenantSlug?: boolean;
};

/**
 * Calls DANA backend with optional Bearer token and tenant header.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const {
    accessToken,
    businessId,
    headers,
    skipStoreHeaders,
    skipTenantSlug,
    ...rest
  } = options;
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const mergedHeaders = new Headers(headers);
  if (accessToken) {
    mergedHeaders.set("Authorization", `Bearer ${accessToken}`);
  }
  if (typeof window !== "undefined" && !skipTenantSlug) {
    const slug = getTenantSlugFromHostname(window.location.hostname);
    if (slug) {
      mergedHeaders.set(HEADER_TENANT_SLUG, slug);
    }
  }
  const bid =
    businessId ??
    (typeof window !== "undefined" ? getStoredBusinessId() : null);
  if (bid) {
    mergedHeaders.set(HEADER_BUSINESS_ID, bid);
  }
  if (typeof window !== "undefined" && !skipStoreHeaders) {
    if (getStoreScopeAll()) {
      mergedHeaders.set(HEADER_STORE_SCOPE, STORE_SCOPE_ALL);
    } else {
      const sid = getStoredStoreId();
      if (sid) {
        mergedHeaders.set(HEADER_STORE_ID, sid);
      }
    }
  }
  const res = await fetch(url, { ...rest, headers: mergedHeaders });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return (await res.json()) as T;
}

export type AuthTokensResponse = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
};

export async function authLogin(
  email: string,
  password: string,
): Promise<AuthTokensResponse> {
  return apiFetch<AuthTokensResponse>("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    skipTenantSlug: true,
    skipStoreHeaders: true,
  });
}

export async function authRegister(body: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<AuthTokensResponse> {
  return apiFetch<AuthTokensResponse>("/api/v1/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    skipTenantSlug: true,
    skipStoreHeaders: true,
  });
}
