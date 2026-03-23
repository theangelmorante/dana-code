"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api-client";
import { getStoredAccessToken } from "@/lib/session";
import { ChartCardSkeleton } from "./dashboard-skeletons";
import { formatMoney } from "./format-dashboard";

const COLORS = [
  "rgb(99 102 241)",
  "rgb(16 185 129)",
  "rgb(245 158 11)",
  "rgb(236 72 153)",
  "rgb(14 165 233)",
];

type Response = {
  period: { from: string; to: string };
  items: { storeId: string; name: string; revenue: number }[];
};

export function DashboardRevenueByStore({
  scopeKey,
  from,
  to,
}: {
  scopeKey: string;
  from: string;
  to: string;
}) {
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
    void apiFetch<Response>(`/api/v1/dashboard/charts/revenue-by-store?${q}`, {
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

  if (loading) return <ChartCardSkeleton />;

  if (err) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        {err}
      </div>
    );
  }

  const chartData =
    data?.items.map((i) => ({
      storeId: i.storeId,
      label: i.name.length > 14 ? `${i.name.slice(0, 14)}…` : i.name,
      revenue: i.revenue,
    })) ?? [];

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        Ingresos por tienda
      </h3>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        Útil con varias tiendas en el alcance actual.
      </p>
      {chartData.length === 0 ? (
        <p className="mt-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
          Sin ventas en el periodo.
        </p>
      ) : (
        <div
          key={`rc-rev-store-${scopeKey}-${from}-${to}`}
          className="mt-4 h-[240px] w-full min-w-0"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-zinc-200 dark:stroke-zinc-700" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "currentColor" }}
                className="text-zinc-600 dark:text-zinc-400"
              />
              <YAxis
                tick={{ fontSize: 11, fill: "currentColor" }}
                className="text-zinc-600 dark:text-zinc-400"
                tickFormatter={(v) => formatMoney(Number(v)).replace("$", "")}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid rgb(228 228 231)",
                  fontSize: 12,
                }}
                formatter={(value) => [
                  formatMoney(Number(value ?? 0)),
                  "Ingresos",
                ]}
              />
              <Bar dataKey="revenue" name="Ingresos" radius={[4, 4, 0, 0]}>
                {chartData.map((row, i) => (
                  <Cell
                    key={row.storeId}
                    fill={COLORS[i % COLORS.length]!}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
