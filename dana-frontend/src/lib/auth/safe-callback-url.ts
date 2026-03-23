/** Avoid open redirects: only same-app relative paths. */
export function safeInternalPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  if (raw.includes("\\") || raw.includes(":")) return "/";
  return raw;
}
