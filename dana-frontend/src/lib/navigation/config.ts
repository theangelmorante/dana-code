import {
  canSeeStorePage,
  canSeeStoresList,
} from "@/lib/workspace-access";
import type { WorkspaceResponse } from "@/lib/workspace-types";
import type { NavGroup, NavItem, NavLink } from "./types";

/**
 * Construye el menú según contexto de workspace (tenant + rol + tiendas).
 * Mientras `loading` es true y no hay datos, se omiten “Tienda” y “Tiendas”.
 */
export function buildMainNavigation(
  workspace: WorkspaceResponse | null,
  options: { loading: boolean },
): NavItem[] {
  const ready = !options.loading;

  const opsChildren: NavLink[] = [];
  if (ready && workspace && canSeeStoresList(workspace)) {
    opsChildren.push({
      kind: "link",
      id: "stores",
      label: "Tiendas",
      href: "/stores",
      icon: "stores",
    });
  }
  opsChildren.push(
    {
      kind: "link",
      id: "products",
      label: "Productos",
      href: "/products",
      icon: "products",
    },
    {
      kind: "link",
      id: "inventory",
      label: "Inventario",
      href: "/inventory",
      icon: "inventory",
    },
  );

  const operations: NavGroup = {
    kind: "group",
    id: "operations",
    label: "Operaciones",
    icon: "operations",
    defaultOpen: true,
    children: opsChildren,
  };

  const items: NavItem[] = [
    {
      kind: "link",
      id: "home",
      label: "Inicio",
      href: "/",
      icon: "home",
    },
  ];

  if (ready && workspace && canSeeStorePage(workspace)) {
    items.push({
      kind: "link",
      id: "store",
      label: "Tienda",
      href: "/store",
      icon: "stores",
    });
  }

  items.push(operations);
  return items;
}
