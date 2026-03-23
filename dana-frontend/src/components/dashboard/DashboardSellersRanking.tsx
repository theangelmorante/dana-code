"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { getStoredAccessToken } from "@/lib/session";
import { ListCardSkeleton } from "./dashboard-skeletons";
import { formatCompact, formatMoney } from "./format-dashboard";

type SellerRow = {
  rank: number;
  userId: string;
  displayName: string;
  email: string | null;
  saleCount: number;
  revenue: number;
};

type Response = {
  period: { from: string; to: string };
  sellers: SellerRow[];
};

export function DashboardSellersRanking({
  scopeKey,
  from,
  to,
}: {
  scopeKey: string;
  from: string;
  to: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<Response | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!scopeKey || !from || !to) {
      queueMicrotask(() => {
        if (!cancelled) {
          setLoading(false);
          setErr("Sin contexto o fechas.");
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
    const q = new URLSearchParams({ from, to });
    void apiFetch<Response>(`/api/v1/dashboard/sellers/ranking?${q}`, {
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
  }, [scopeKey, from, to]);

  if (loading) return <ListCardSkeleton />;

  if (err) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        {err}
      </div>
    );
  }

  const sellers = data?.sellers ?? [];
  const top5 = sellers.slice(0, 5);

  return (
    <>
      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Mejores vendedores
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Por ingresos en el periodo (ventas con vendedor asignado).
            </p>
          </div>
          {sellers.length > 5 && (
            <button
              type="button"
              className="shrink-0 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
              onClick={() => dialogRef.current?.showModal()}
            >
              Ver más
            </button>
          )}
        </div>
        {sellers.length === 0 ? (
          <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Sin ventas con vendedor en el periodo.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {top5.map((s) => (
              <li
                key={`seller-top-${s.userId}-${s.rank}`}
                className="flex items-center gap-3 border-b border-zinc-100 pb-3 last:border-0 dark:border-zinc-800"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                  {s.rank}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {s.displayName}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {formatCompact(s.saleCount)} ventas · {formatMoney(s.revenue)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className="w-[min(100%,32rem)] rounded-xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-xl backdrop:bg-black/50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-700">
          <h4 className="text-sm font-semibold">Ranking completo</h4>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {sellers.length} vendedor(es)
          </p>
        </div>
        <div className="max-h-[min(70vh,420px)] overflow-auto px-2 py-2">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white text-xs font-medium uppercase text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="px-2 py-2">#</th>
                <th className="px-2 py-2">Nombre</th>
                <th className="px-2 py-2 text-right">Ventas</th>
                <th className="px-2 py-2 text-right">Ingresos</th>
              </tr>
            </thead>
            <tbody>
              {sellers.map((s) => (
                <tr
                  key={`seller-row-${s.userId}-${s.rank}`}
                  className="border-t border-zinc-100 dark:border-zinc-800"
                >
                  <td className="px-2 py-2 tabular-nums text-zinc-500">
                    {s.rank}
                  </td>
                  <td className="max-w-[140px] truncate px-2 py-2">
                    {s.displayName}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {formatCompact(s.saleCount)}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {formatMoney(s.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-zinc-200 p-3 dark:border-zinc-700">
          <button
            type="button"
            className="w-full rounded-lg bg-zinc-900 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
            onClick={() => dialogRef.current?.close()}
          >
            Cerrar
          </button>
        </div>
      </dialog>
    </>
  );
}
