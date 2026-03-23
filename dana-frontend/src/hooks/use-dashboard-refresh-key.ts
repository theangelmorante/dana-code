"use client";

import { useEffect, useState } from "react";
import {
  getStoredBusinessId,
  getStoredStoreId,
  getStoreScopeAll,
} from "@/lib/session";

/**
 * Clave estable para cabeceras de API (negocio + alcance de tienda).
 * Usar una sola instancia en la página y pasarla como prop a los widgets.
 */
export function computeDashboardScopeKey(): string {
  if (typeof window === "undefined") return "";
  return `${getStoredBusinessId() ?? ""}|${getStoreScopeAll() ? "all" : getStoredStoreId() ?? ""}`;
}

export function useDashboardScopeKey(): string {
  const [key, setKey] = useState(computeDashboardScopeKey);

  useEffect(() => {
    const sync = () => setKey(computeDashboardScopeKey());
    sync();
    window.addEventListener("dana-store-context", sync);
    return () => window.removeEventListener("dana-store-context", sync);
  }, []);

  return key;
}

/** @deprecated Usar `useDashboardScopeKey` */
export const useDashboardRefreshKey = useDashboardScopeKey;
