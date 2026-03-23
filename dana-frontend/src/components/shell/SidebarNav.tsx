"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useId, useState } from "react";
import type { NavGroup, NavItem, NavLink } from "@/lib/navigation/types";
import { isNavLink } from "@/lib/navigation/types";
import {
  groupHasActiveChild,
  isHrefActive,
  isLinkActive,
} from "@/lib/navigation/utils";
import { cn } from "@/lib/cn";
import { NavGlyph } from "./NavGlyph";

const chevronTransition =
  "transition-transform duration-300 ease-[cubic-bezier(0.34,1.2,0.64,1)] motion-reduce:duration-150";

/** Flecha de submenú: compacta, trazo fino, color suave. */
function SubmenuChevron({
  open,
  density = "default",
}: {
  open: boolean;
  density?: "compact" | "default";
}) {
  return (
    <svg
      className={cn(
        chevronTransition,
        "shrink-0 text-zinc-400 dark:text-zinc-500",
        "group-hover:text-zinc-600 dark:group-hover:text-zinc-400",
        density === "compact" ? "size-4" : "size-6",
        open && "rotate-180",
      )}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M9 11.25l3 3 3-3" />
    </svg>
  );
}

type SidebarNavProps = {
  items: NavItem[];
  collapsed: boolean;
};

/** Expande/contrae altura con transición (grid 0fr → 1fr). */
function AnimatedSubmenu({
  id,
  open,
  collapsed,
  children,
}: {
  id: string;
  open: boolean;
  collapsed: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none motion-reduce:duration-0",
        open
          ? "grid-rows-[1fr] ease-[cubic-bezier(0.32,0.72,0,1)]"
          : "grid-rows-[0fr] ease-in",
      )}
    >
      <div
        className="min-h-0 overflow-hidden"
        aria-hidden={!open}
        {...(!open ? { inert: true } : {})}
      >
        <div
          id={id}
          className={cn(
            "flex flex-col gap-0.5 border-l border-zinc-200 dark:border-zinc-700",
            collapsed ? "pl-1 pt-1" : "ml-1 pl-2 pt-0.5",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function rowClasses(active: boolean, depth: number, collapsed: boolean) {
  return cn(
    "flex min-h-10 w-full items-center rounded-md py-2 text-sm transition-colors",
    collapsed ? "justify-center px-2" : "gap-3 px-3",
    depth > 0 && !collapsed && "pl-9",
    depth > 0 && collapsed && "px-2",
    active
      ? "pointer-events-none cursor-default bg-zinc-900 font-medium text-white ring-1 ring-zinc-700/80 dark:bg-zinc-100 dark:text-zinc-900 dark:ring-zinc-300/80"
      : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/80",
  );
}

function NavLeafRow({
  item,
  depth,
  collapsed,
}: {
  item: NavLink;
  depth: number;
  collapsed: boolean;
}) {
  const pathname = usePathname();
  const active = isLinkActive(pathname, item);

  if (active) {
    return (
      <span
        className={rowClasses(true, depth, collapsed)}
        aria-current="page"
        aria-label={item.label}
        title={collapsed ? item.label : undefined}
        tabIndex={-1}
      >
        <NavGlyph name={item.icon} className={collapsed ? undefined : "opacity-90"} />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      prefetch
      className={rowClasses(false, depth, collapsed)}
      scroll
      aria-label={item.label}
      title={collapsed ? item.label : undefined}
    >
      <NavGlyph name={item.icon} />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

function GroupHeaderLink({
  href,
  label,
  active,
  icon,
  collapsed,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: NavGroup["icon"];
  collapsed: boolean;
}) {
  if (active) {
    return (
      <span
        className={cn(
          "pointer-events-none flex min-h-10 w-full cursor-default items-center rounded-md py-2 text-sm font-medium",
          collapsed ? "justify-center px-2" : "gap-3 px-3",
          "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900",
        )}
        aria-current="page"
        aria-label={label}
        title={collapsed ? label : undefined}
      >
        <NavGlyph name={icon} />
        {!collapsed && <span className="truncate">{label}</span>}
      </span>
    );
  }
  return (
    <Link
      href={href}
      prefetch
      className={cn(
        "flex min-h-10 w-full items-center rounded-md py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/80",
        collapsed ? "justify-center px-2" : "gap-3 px-3",
      )}
      aria-label={label}
      title={collapsed ? label : undefined}
    >
      <NavGlyph name={icon} />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}

function NavGroupBlock({
  group,
  collapsed,
}: {
  group: NavGroup;
  collapsed: boolean;
}) {
  const pathname = usePathname();
  const panelId = useId();
  const childActive = groupHasActiveChild(pathname, group);
  const [internalOpen, setInternalOpen] = useState(
    () => group.defaultOpen ?? false,
  );
  const open = childActive || internalOpen;

  const headerHref = group.href;
  const headerActive = headerHref ? isHrefActive(pathname, headerHref) : false;

  if (collapsed) {
    return (
      <div className="space-y-1">
        <div className="flex flex-col items-center gap-0.5">
          {headerHref ? (
            <div className="w-full">
              <GroupHeaderLink
                href={headerHref}
                label={group.label}
                active={headerActive}
                icon={group.icon}
                collapsed
              />
            </div>
          ) : (
            <button
              type="button"
              className="group flex w-full flex-col items-center gap-0.5 rounded-md py-2 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/80"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setInternalOpen((v) => !v)}
              aria-label={
                open
                  ? `${group.label}: contraer submenú`
                  : `${group.label}: expandir submenú`
              }
              title={group.label}
            >
              <NavGlyph name={group.icon} />
              <SubmenuChevron open={open} density="compact" />
            </button>
          )}
          {headerHref && (
            <button
              type="button"
              className="group flex size-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setInternalOpen((v) => !v)}
              aria-label={
                open ? "Contraer submenú" : "Expandir submenú"
              }
            >
              <SubmenuChevron open={open} density="compact" />
            </button>
          )}
        </div>
        <AnimatedSubmenu id={panelId} open={open} collapsed>
          {group.children.map((child) => (
            <NavLeafRow
              key={child.id}
              item={child}
              depth={1}
              collapsed
            />
          ))}
        </AnimatedSubmenu>
      </div>
    );
  }

  return (
    <div className="space-y-0.5">
      <div className="flex min-h-10 items-center gap-1">
        {headerHref ? (
          <div className="min-w-0 flex-1">
            <GroupHeaderLink
              href={headerHref}
              label={group.label}
              active={headerActive}
              icon={group.icon}
              collapsed={false}
            />
          </div>
        ) : (
          <span className="flex flex-1 items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-500">
            <NavGlyph name={group.icon} className="opacity-80" />
            {group.label}
          </span>
        )}
        <button
          type="button"
          className="group flex size-9 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setInternalOpen((v) => !v)}
          aria-label={open ? "Contraer sección" : "Expandir sección"}
        >
          <SubmenuChevron open={open} density="default" />
        </button>
      </div>
      <AnimatedSubmenu id={panelId} open={open} collapsed={false}>
        {group.children.map((child) => (
          <NavLeafRow
            key={child.id}
            item={child}
            depth={1}
            collapsed={false}
          />
        ))}
      </AnimatedSubmenu>
    </div>
  );
}

export function SidebarNav({ items, collapsed }: SidebarNavProps) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Principal">
      {items.map((item) =>
        isNavLink(item) ? (
          <NavLeafRow
            key={item.id}
            item={item}
            depth={0}
            collapsed={collapsed}
          />
        ) : (
          <NavGroupBlock key={item.id} group={item} collapsed={collapsed} />
        ),
      )}
    </nav>
  );
}
