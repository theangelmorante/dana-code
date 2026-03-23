"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { buildMainNavigation } from "@/lib/navigation";
import { useWorkspace } from "@/lib/workspace-context";
import { cn } from "@/lib/cn";
import { SidebarNav } from "./SidebarNav";
import { SignOutButton } from "./SignOutButton";
import { TenantWorkspaceBar } from "./TenantWorkspaceBar";
import { useIsLg } from "./use-is-lg";

const SIDEBAR_COLLAPSED_KEY = "dana_nav_collapsed";

type AppShellProps = {
  children: React.ReactNode;
};

function PanelToggleIcon({ direction }: { direction: "collapse" | "expand" }) {
  if (direction === "collapse") {
    return (
      <svg
        className="size-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <path d="M11 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18 5v14" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg
      className="size-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M4 12h10" strokeLinecap="round" />
      <path d="M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AppShell({ children }: AppShellProps) {
  const { workspace, loading: workspaceLoading } = useWorkspace();
  const navItems = buildMainNavigation(workspace, {
    loading: workspaceLoading,
  });
  const pathname = usePathname();
  const isLg = useIsLg();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const v = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
        if (v === "1") setSidebarCollapsed(true);
      } catch {
        /* ignore */
      }
      setPrefsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      localStorage.setItem(
        SIDEBAR_COLLAPSED_KEY,
        sidebarCollapsed ? "1" : "0",
      );
    } catch {
      /* ignore */
    }
  }, [sidebarCollapsed, prefsLoaded]);

  const railCollapsed = isLg && sidebarCollapsed;

  useEffect(() => {
    queueMicrotask(() => setDrawerOpen(false));
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    queueMicrotask(() => {
      const el = drawerRef.current?.querySelector<HTMLElement>(
        "a[href],button:not([disabled])",
      );
      el?.focus();
    });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 lg:hidden">
        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-md text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
          aria-expanded={drawerOpen}
          aria-controls="dana-nav-drawer"
          onClick={() => setDrawerOpen((o) => !o)}
          aria-label={drawerOpen ? "Cerrar menú" : "Abrir menú"}
        >
          {drawerOpen ? (
            <svg
              className="size-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          ) : (
            <svg
              className="size-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            </svg>
          )}
        </button>
        <Link
          href="/"
          className="font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
          prefetch
        >
          DANA
        </Link>
      </header>

      <div className="lg:hidden">
        <TenantWorkspaceBar />
      </div>

      <div
        role="presentation"
        className={cn(
          "fixed inset-0 z-40 bg-black/50 transition-opacity lg:hidden",
          drawerOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
      />

      <aside
        ref={drawerRef}
        id="dana-nav-drawer"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-zinc-200 bg-white shadow-xl transition-[transform,width] duration-200 ease-out dark:border-zinc-800 dark:bg-zinc-900",
          "w-[min(100vw-3rem,18rem)] max-w-[18rem]",
          railCollapsed && "lg:w-16 lg:min-w-16 lg:max-w-none",
          !railCollapsed && "lg:w-72 lg:max-w-[18rem]",
          drawerOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          "lg:shadow-none",
        )}
        aria-label="Navegación principal"
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-zinc-200 px-3 dark:border-zinc-800 lg:h-16",
            railCollapsed ? "justify-center lg:justify-center" : "justify-between",
          )}
        >
          {railCollapsed ? (
            <>
              <button
                type="button"
                className="hidden size-10 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 lg:inline-flex"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Expandir menú"
                title="Expandir menú"
              >
                <PanelToggleIcon direction="expand" />
              </button>
              <button
                type="button"
                className="inline-flex size-10 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 lg:hidden"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar menú"
              >
                <svg
                  className="size-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                </svg>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/"
                className="font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
                prefetch
              >
                DANA
              </Link>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="inline-flex size-10 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 lg:hidden"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Cerrar menú"
                >
                  <svg
                    className="size-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden
                  >
                    <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="hidden size-10 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 lg:inline-flex"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label="Contraer menú"
                  title="Contraer menú"
                >
                  <PanelToggleIcon direction="collapse" />
                </button>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-2 py-4 lg:px-3">
          <div className="flex flex-col gap-4">
            <SidebarNav
              items={navItems}
              collapsed={railCollapsed}
            />
          </div>
          <div className="mt-auto flex flex-col gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <SignOutButton collapsed={railCollapsed} />
          </div>
        </div>
      </aside>

      <div
        className={cn(
          "transition-[padding] duration-200 ease-out",
          railCollapsed ? "lg:pl-16" : "lg:pl-72",
        )}
      >
        <div className="hidden lg:block">
          <TenantWorkspaceBar />
        </div>
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
