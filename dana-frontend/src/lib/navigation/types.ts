import type { NavIconName } from "./icon-names";

/**
 * Definición declarativa del menú. Añade entradas aquí; el shell las renderiza.
 * - `link`: ruta directa (Next.js `href`).
 * `group`: sección desplegable con `children` (subpáginas).
 */
export type NavLink = {
  kind: "link";
  id: string;
  label: string;
  href: string;
  icon: NavIconName;
};

export type NavGroup = {
  kind: "group";
  id: string;
  label: string;
  icon: NavIconName;
  /** Si existe, el título del grupo también es enlace (p. ej. índice de sección). */
  href?: string;
  defaultOpen?: boolean;
  children: NavLink[];
};

export type NavItem = NavLink | NavGroup;

export function isNavLink(item: NavItem): item is NavLink {
  return item.kind === "link";
}

export function isNavGroup(item: NavItem): item is NavGroup {
  return item.kind === "group";
}
