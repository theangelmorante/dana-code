import type { NavGroup, NavItem, NavLink } from "./types";
import { isNavLink } from "./types";

/** Ruta activa: exacta para `/`, prefijo para el resto (subrutas). */
export function isHrefActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isLinkActive(pathname: string, item: NavLink): boolean {
  return isHrefActive(pathname, item.href);
}

export function groupHasActiveChild(pathname: string, group: NavGroup): boolean {
  return group.children.some((c) => isHrefActive(pathname, c.href));
}

export function flattenNavLinks(items: NavItem[]): NavLink[] {
  const out: NavLink[] = [];
  for (const item of items) {
    if (isNavLink(item)) out.push(item);
    else out.push(...item.children);
  }
  return out;
}
