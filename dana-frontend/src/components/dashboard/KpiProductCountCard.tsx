"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { getStoredAccessToken } from "@/lib/session";
import { KpiCardSkeleton } from "./dashboard-skeletons";

type ProductCount = { productCount: number };

export function KpiProductCountCard({ scopeKey }: { scopeKey: string }) {
  const [data, setData] = useState<ProductCount | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!scopeKey) {
      queueMicrotask(() => {
        if (!cancelled) {
          setLoading(false);
          setErr("Sin contexto de negocio o tienda.");
        }
      });
      return () => {
        cancelled = true;
      };
    }
    const token = getStoredAccessToken();
    if (!token) {
      queueMicrotask(() => {
        if (!cancelled) {
          setLoading(false);
          setErr("Sesión no disponible.");
        }
      });
      return () => {
        cancelled = true;
      };
    }
    void apiFetch<ProductCount>("/api/v1/dashboard/kpis/product-count", {
      accessToken: token,
    })
      .then((r) => {
        if (!cancelled) {
          setErr(null);
          setData(r);
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setErr(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scopeKey]);

  if (loading) return <KpiCardSkeleton />;

  if (err || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        {err ?? "No se pudo cargar el conteo de productos."}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Productos en alcance
      </p>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
        {data.productCount}
      </p>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
        Distintos SKUs con inventario en la(s) tienda(s) seleccionada(s).
      </p>
    </div>
  );
}
