/** Respuesta de `GET /api/v1/me/context` (alineada con el backend). */
export type WorkspaceCurrentTenant = {
  businessId: string;
  name: string;
  slug: string;
  stores: { id: string; name: string }[];
  canSelectAllStores: boolean;
  membershipRole: "OWNER" | "MANAGER" | "STAFF" | null;
};

export type WorkspaceResponse = {
  businesses: { id: string; name: string; slug: string }[];
  currentTenant: WorkspaceCurrentTenant | null;
  isSystemAdmin: boolean;
};
