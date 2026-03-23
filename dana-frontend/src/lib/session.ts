import { SESSION_COOKIE_ACCESS_CLIENT } from "@/lib/auth/constants";

export const STORAGE_ACCESS_TOKEN = "dana_access_token";
export const STORAGE_BUSINESS_ID = "dana_business_id";
export const STORAGE_STORE_SCOPE = "dana_store_scope";
export const STORAGE_STORE_ID = "dana_store_id";

/** Sync Bearer token to HttpOnly cookies (middleware). Same-origin only. */
export async function commitServerSession(
  accessToken: string,
  businessId: string,
): Promise<void> {
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken, businessId }),
    credentials: "same-origin",
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || `Session sync failed (${res.status})`);
  }
}

/** For users who only had localStorage before cookies existed. */
export async function syncServerSessionFromStorage(): Promise<boolean> {
  const token = getStoredAccessToken();
  if (!token) return false;
  try {
    await commitServerSession(token, getStoredBusinessId() ?? "");
    return true;
  } catch {
    return false;
  }
}

function readClientCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const parts = `; ${document.cookie}`.split(`; ${name}=`);
  if (parts.length < 2) return null;
  return parts.pop()?.split(";").shift() ?? null;
}

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  const fromLs = window.localStorage.getItem(STORAGE_ACCESS_TOKEN);
  if (fromLs) return fromLs;
  return readClientCookie(SESSION_COOKIE_ACCESS_CLIENT);
}

export function getStoredBusinessId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_BUSINESS_ID);
}

export function setSession(token: string, businessId: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_ACCESS_TOKEN, token);
  window.localStorage.setItem(STORAGE_BUSINESS_ID, businessId);
  window.dispatchEvent(new Event("dana-store-context"));
}

export function clearSession(): void {
  window.localStorage.removeItem(STORAGE_ACCESS_TOKEN);
  window.localStorage.removeItem(STORAGE_BUSINESS_ID);
  window.localStorage.removeItem(STORAGE_STORE_SCOPE);
  window.localStorage.removeItem(STORAGE_STORE_ID);
  document.cookie = `${SESSION_COOKIE_ACCESS_CLIENT}=; path=/; max-age=0`;
  const domain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN?.trim();
  if (domain) {
    document.cookie = `${SESSION_COOKIE_ACCESS_CLIENT}=; path=/; max-age=0; domain=${domain}`;
  }
}

export function getStoreScopeAll(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_STORE_SCOPE) === "all";
}

export function getStoredStoreId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_STORE_ID);
}

/** Persiste alcance de tienda para cabeceras API; dispara `dana-store-context`. */
export function setStoreContext(scopeAll: boolean, storeId: string | null): void {
  if (typeof window === "undefined") return;
  if (scopeAll) {
    window.localStorage.setItem(STORAGE_STORE_SCOPE, "all");
    window.localStorage.removeItem(STORAGE_STORE_ID);
  } else if (storeId) {
    window.localStorage.removeItem(STORAGE_STORE_SCOPE);
    window.localStorage.setItem(STORAGE_STORE_ID, storeId);
  } else {
    window.localStorage.removeItem(STORAGE_STORE_SCOPE);
    window.localStorage.removeItem(STORAGE_STORE_ID);
  }
  window.dispatchEvent(new Event("dana-store-context"));
}

export async function logoutClient(): Promise<void> {
  clearSession();
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
  }).catch(() => {});
}
