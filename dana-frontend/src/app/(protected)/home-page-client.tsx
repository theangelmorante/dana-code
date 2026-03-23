"use client";

import { useEffect, useState } from "react";
import { DashboardDateRangeBar } from "@/components/dashboard/DashboardDateRangeBar";
import { DashboardRevenueByStore } from "@/components/dashboard/DashboardRevenueByStore";
import { DashboardSalesTimeseries } from "@/components/dashboard/DashboardSalesTimeseries";
import { DashboardSellersRanking } from "@/components/dashboard/DashboardSellersRanking";
import { DashboardTopMarginChart } from "@/components/dashboard/DashboardTopMarginChart";
import { DashboardTopUnitsChart } from "@/components/dashboard/DashboardTopUnitsChart";
import { defaultDashboardDateRange } from "@/components/dashboard/format-dashboard";
import { KpiProductCountCard } from "@/components/dashboard/KpiProductCountCard";
import { KpiTeamCard } from "@/components/dashboard/KpiTeamCard";
import { useDashboardScopeKey } from "@/hooks/use-dashboard-refresh-key";
import { apiFetch } from "@/lib/api-client";
import { getStoredAccessToken, logoutClient } from "@/lib/session";

type MeResponse = {
  id: string;
  email: string;
  displayName: string | null;
  isSystemAdmin: boolean;
  businesses: { businessId: string; role: string; name: string; slug: string }[];
};

export function HomePageClient() {
  const scopeKey = useDashboardScopeKey();
  const [{ from, to }, setRange] = useState(defaultDashboardDateRange);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [meErr, setMeErr] = useState<string | null>(null);

  useEffect(() => {
    const token = getStoredAccessToken();
    if (!token) {
      void logoutClient().then(() => {
        window.location.href = "/login";
      });
      return;
    }
    apiFetch<MeResponse>("/api/v1/me", { accessToken: token })
      .then(setMe)
      .catch((e: Error) => setMeErr(e.message));
  }, []);

  const greeting =
    me?.displayName?.trim() || me?.email?.split("@")[0] || "equipo";

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Inicio
        </h1>
        {meErr ? (
          <p className="text-sm text-amber-700 dark:text-amber-400">{meErr}</p>
        ) : me ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Hola, {greeting}.
          </p>
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Cargando sesión…
          </p>
        )}
        {me?.isSystemAdmin && (
          <p className="text-xs font-medium uppercase text-amber-700 dark:text-amber-400">
            Administrador de plataforma
          </p>
        )}
      </header>

      <section aria-label="Rango de fechas del dashboard">
        <DashboardDateRangeBar
          key={`${from}|${to}`}
          from={from}
          to={to}
          onApply={(f, t) => setRange({ from: f, to: t })}
        />
      </section>

      <section aria-label="Equipo y catálogo" className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Equipo y catálogo
        </h2>
        <KpiTeamCard key={`kpi-team-${scopeKey}`} scopeKey={scopeKey} />
        <KpiProductCountCard
          key={`kpi-products-${scopeKey}`}
          scopeKey={scopeKey}
        />
      </section>

      <section aria-label="Ventas y gráficas" className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Ventas
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <DashboardSalesTimeseries
            key={`chart-ts-${scopeKey}-${from}-${to}`}
            scopeKey={scopeKey}
            from={from}
            to={to}
          />
          <DashboardRevenueByStore
            key={`chart-stores-${scopeKey}-${from}-${to}`}
            scopeKey={scopeKey}
            from={from}
            to={to}
          />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <DashboardTopUnitsChart
            key={`chart-units-${scopeKey}-${from}-${to}`}
            scopeKey={scopeKey}
            from={from}
            to={to}
          />
          <DashboardTopMarginChart
            key={`chart-margin-${scopeKey}-${from}-${to}`}
            scopeKey={scopeKey}
            from={from}
            to={to}
          />
        </div>
        <DashboardSellersRanking
          key={`sellers-${scopeKey}-${from}-${to}`}
          scopeKey={scopeKey}
          from={from}
          to={to}
        />
      </section>
    </div>
  );
}
