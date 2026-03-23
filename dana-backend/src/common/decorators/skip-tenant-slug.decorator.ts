import { SetMetadata } from "@nestjs/common";

export const SKIP_TENANT_SLUG_KEY = "skipTenantSlug";

/** Skips `TenantSlugGuard` (e.g. `/me`, cross-tenant business list). */
export const SkipTenantSlug = () => SetMetadata(SKIP_TENANT_SLUG_KEY, true);
