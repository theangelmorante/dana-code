/** Shared enums and types for DANA apps (English-only public API). */

export enum BusinessMembershipRole {
  OWNER = "OWNER",
  MANAGER = "MANAGER",
  STAFF = "STAFF",
}

export enum MembershipStatus {
  ACTIVE = "ACTIVE",
  INVITED = "INVITED",
  SUSPENDED = "SUSPENDED",
}

export const HEADER_BUSINESS_ID = "x-business-id";
/** First label of the app hostname (e.g. central-perk from central-perk.localhost). */
export const HEADER_TENANT_SLUG = "x-tenant-slug";
export const HEADER_STORE_ID = "x-store-id";
/** Send literal `all` to aggregate across all stores the user may access. */
export const HEADER_STORE_SCOPE = "x-store-scope";
export const STORE_SCOPE_ALL = "all";
