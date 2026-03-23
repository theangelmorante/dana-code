"use client";

import { useState } from "react";
import { DashboardDateRangeBar } from "@/components/dashboard/DashboardDateRangeBar";
import { DashboardRevenueByStore } from "@/components/dashboard/DashboardRevenueByStore";
import { DashboardSalesTimeseries } from "@/components/dashboard/DashboardSalesTimeseries";
import { DashboardSellersRanking } from "@/components/dashboard/DashboardSellersRanking";
import { DashboardTopMarginChart } from "@/components/dashboard/DashboardTopMarginChart";
import { DashboardTopUnitsChart } from "@/components/dashboard/DashboardTopUnitsChart";
import { defaultDashboardDateRange } from "@/components/dashboard/format-dashboard";
import { KpiProductCountCard } from "@/components/dashboard/KpiProductCountCard";
import { KpiTeamCard } from "@/components/dashboard/KpiTeamCard";

type Props = {
  scopeKey: string;
};

/** Misma composición que el inicio, para reutilizar widgets con el alcance de tienda actual. */
export function StoreDashboardSection({ scopeKey }: Props) {
  const [{ from, to }, setRange] = useState(defaultDashboardDateRange);

  return (
    <div className="space-y-8">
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
