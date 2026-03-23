const RESERVED_FIRST_LABELS = new Set([
  "www",
  "app",
  "login",
  "register",
  "api",
  "cdn",
  "static",
]);

/**
 * First DNS label as tenant slug, or null if bare host / reserved.
 * Matches browser `getTenantSlugFromHostname` semantics.
 */
export function tenantSlugFromHost(hostname: string): string | null {
  const host = hostname.split(":")[0]?.toLowerCase().trim() ?? "";
  if (!host || host === "localhost" || host === "127.0.0.1") {
    return null;
  }
  const parts = host.split(".");
  if (parts.length < 2) {
    return null;
  }
  const first = parts[0];
  if (!first || RESERVED_FIRST_LABELS.has(first)) {
    return null;
  }
  return first;
}

export function normalizeTenantSlug(slug: string): string {
  return slug.trim().toLowerCase();
}
