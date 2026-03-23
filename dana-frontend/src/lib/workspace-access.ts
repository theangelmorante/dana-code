import type { WorkspaceResponse } from "./workspace-types";

function tenant(ctx: WorkspaceResponse | null) {
  return ctx?.currentTenant ?? null;
}

/** Al menos una tienda accesible → enlace “Tienda” (/store). */
export function canSeeStorePage(ctx: WorkspaceResponse | null): boolean {
  const t = tenant(ctx);
  return !!t && t.stores.length > 0;
}

/**
 * Listado /stores: OWNER, admin de plataforma, o MANAGER con más de una tienda.
 */
export function canSeeStoresList(ctx: WorkspaceResponse | null): boolean {
  if (!ctx) return false;
  if (ctx.isSystemAdmin) return true;
  const t = tenant(ctx);
  if (!t) return false;
  if (t.membershipRole === "OWNER") return true;
  if (t.membershipRole === "MANAGER" && t.stores.length > 1) return true;
  return false;
}

/** Editar / eliminar tienda y mutaciones sensibles: OWNER o admin de plataforma. */
export function canManageStores(ctx: WorkspaceResponse | null): boolean {
  if (!ctx) return false;
  if (ctx.isSystemAdmin) return true;
  const t = tenant(ctx);
  return t?.membershipRole === "OWNER";
}

/** Crear tienda: misma regla que gestión. */
export function canCreateStore(ctx: WorkspaceResponse | null): boolean {
  return canManageStores(ctx);
}

/** Catálogo: crear/editar/eliminar productos e imágenes — admin, dueño o manager. */
export function canManageProducts(ctx: WorkspaceResponse | null): boolean {
  if (!ctx) return false;
  if (ctx.isSystemAdmin) return true;
  const t = tenant(ctx);
  const r = t?.membershipRole;
  return r === "OWNER" || r === "MANAGER";
}
