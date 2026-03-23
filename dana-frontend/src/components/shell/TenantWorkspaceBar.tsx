"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  useSyncWorkspaceBusinessId,
  useWorkspace,
} from "@/lib/workspace-context";
import {
  setStoreContext,
  getStoreScopeAll,
  getStoredStoreId,
} from "@/lib/session";
import { getTenantSlugFromHostname } from "@/lib/tenant-host";

export function TenantWorkspaceBar() {
  const router = useRouter();
  const { workspace, loading } = useWorkspace();
  const [slug] = useState<string | null>(() =>
    typeof window !== "undefined"
      ? getTenantSlugFromHostname(window.location.hostname)
      : null,
  );

  const [storeQuery, setStoreQuery] = useState("");
  const [open, setOpen] = useState(false);

  const current = workspace?.currentTenant ?? null;
  useSyncWorkspaceBusinessId(current);

  useEffect(() => {
    if (!current?.stores.length) return;
    const hasAll = getStoreScopeAll();
    const sid = getStoredStoreId();
    if (hasAll || sid) return;
    if (current.canSelectAllStores) {
      setStoreContext(true, null);
    } else if (current.stores.length === 1) {
      setStoreContext(false, current.stores[0]!.id);
    }
  }, [current]);

  const filteredStores = useMemo(() => {
    if (!current) return [];
    const q = storeQuery.trim().toLowerCase();
    if (!q) return current.stores;
    return current.stores.filter((s) => s.name.toLowerCase().includes(q));
  }, [current, storeQuery]);

  function applySelection(scopeAll: boolean, id: string | null) {
    setStoreContext(scopeAll, id);
    setOpen(false);
    setStoreQuery("");
    router.refresh();
  }

  if (!slug) {
    return (
      <div className="flex min-h-10 flex-wrap items-center gap-3 border-b border-zinc-200 bg-zinc-50/90 px-4 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900/80">
        <span className="text-zinc-600 dark:text-zinc-400">
          Sin subdominio de negocio.
        </span>
        <Link
          href="/select-tenant"
          className="font-medium text-zinc-900 underline dark:text-zinc-100"
        >
          Elegir negocio
        </Link>
      </div>
    );
  }

  if (loading && !workspace) {
    return (
      <div className="flex min-h-10 flex-wrap items-center gap-2 border-b border-zinc-200 bg-zinc-50/90 px-4 py-2 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-400">
        Cargando negocio…
      </div>
    );
  }

  if (!current) {
    return (
      <div className="flex min-h-10 flex-wrap items-center gap-2 border-b border-zinc-200 bg-amber-50/90 px-4 py-2 text-sm text-amber-900 dark:border-zinc-800 dark:bg-amber-950/40 dark:text-amber-200">
        <span>No tienes acceso a este negocio o el slug no existe.</span>
        <Link
          className="font-medium underline"
          href="/select-tenant"
        >
          Elegir otro negocio
        </Link>
      </div>
    );
  }

  const label =
    current.stores.length === 0
      ? "Sin tiendas asignadas"
      : getStoreScopeAll()
        ? "Todas las tiendas"
        : current.stores.find((s) => s.id === getStoredStoreId())?.name ??
          "Elegir tienda";

  return (
    <div className="relative z-20 flex min-h-11 flex-wrap items-center gap-3 border-b border-zinc-200 bg-white/95 px-4 py-2 text-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Negocio
        </p>
        <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
          {current.name}
        </p>
      </div>

      <div className="relative">
        <button
          type="button"
          className="flex min-w-[10rem] max-w-[14rem] items-center justify-between gap-2 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-left text-sm text-zinc-900 shadow-sm hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="truncate">{label}</span>
          <span className="text-zinc-400" aria-hidden>
            ▾
          </span>
        </button>
        {open && (
          <div
            className="absolute right-0 mt-1 w-[min(100vw-2rem,18rem)] rounded-md border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
            role="listbox"
          >
            <div className="border-b border-zinc-100 px-2 pb-2 dark:border-zinc-800">
              <input
                type="search"
                autoComplete="off"
                placeholder="Buscar tienda…"
                className="mt-1 w-full rounded border border-zinc-200 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                value={storeQuery}
                onChange={(e) => setStoreQuery(e.target.value)}
              />
            </div>
            <ul className="max-h-52 overflow-y-auto py-1">
              {current.canSelectAllStores && (
                <li>
                  <button
                    type="button"
                    role="option"
                    aria-selected={getStoreScopeAll()}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    onClick={() => applySelection(true, null)}
                  >
                    Todas las tiendas
                  </button>
                </li>
              )}
              {filteredStores.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={
                      !getStoreScopeAll() && getStoredStoreId() === s.id
                    }
                    className="w-full px-3 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    onClick={() => applySelection(false, s.id)}
                  >
                    {s.name}
                  </button>
                </li>
              ))}
              {filteredStores.length === 0 && (
                <li className="px-3 py-2 text-xs text-zinc-500">
                  Sin resultados
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {workspace?.isSystemAdmin && (
        <Link
          href="/select-tenant"
          className="shrink-0 text-xs font-medium text-zinc-600 underline dark:text-zinc-400"
        >
          Cambiar negocio
        </Link>
      )}
    </div>
  );
}
