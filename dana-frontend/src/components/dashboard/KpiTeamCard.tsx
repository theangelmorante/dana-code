"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { getStoredAccessToken } from "@/lib/session";
import { KpiCardSkeleton } from "./dashboard-skeletons";

type TeamKpis = { staffCount: number; managerCount: number };

export function KpiTeamCard({ scopeKey }: { scopeKey: string }) {
  const [data, setData] = useState<TeamKpis | null>(null);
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
    void apiFetch<TeamKpis>("/api/v1/dashboard/kpis/team", { accessToken: token })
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

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div key="sk-staff">
          <KpiCardSkeleton />
        </div>
        <div key="sk-managers">
          <KpiCardSkeleton />
        </div>
      </div>
    );
  }

  if (err || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        {err ?? "No se pudieron cargar los KPIs de equipo."}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Staff en tienda(s)
        </p>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
          {data.staffCount}
        </p>
      </div>
      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Managers en tienda(s)
        </p>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
          {data.managerCount}
        </p>
      </div>
    </div>
  );
}
