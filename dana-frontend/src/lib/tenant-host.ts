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
 * Primer segmento del hostname como slug de tenant (`central-perk` en `central-perk.localhost`).
 * `localhost` sin subdominio → null.
 */
export function getTenantSlugFromHostname(hostname: string): string | null {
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

/**
 * Origen de la app para un tenant (p. ej. `http://central-perk.localhost:3000`).
 */
export function tenantOriginForSlug(slug: string): string {
  const root = (process.env.NEXT_PUBLIC_ROOT_HOST ?? "localhost:3000").trim();
  const colon = root.indexOf(":");
  const baseHost = colon >= 0 ? root.slice(0, colon) : root;
  const port = colon >= 0 ? root.slice(colon + 1) : "";
  const proto =
    typeof window !== "undefined" ? window.location.protocol : "http:";
  const host = `${slug}.${baseHost}`;
  return port ? `${proto}//${host}:${port}` : `${proto}//${host}`;
}
