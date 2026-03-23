"use client";

import { useEffect, useId, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api-client";
import { getStoredAccessToken } from "@/lib/session";
import { ChartCardSkeleton } from "./dashboard-skeletons";
import { formatCompact, formatMoney } from "./format-dashboard";

type Response = {
  period: { from: string; to: string };
  points: { date: string; revenue: number; saleCount: number }[];
};

export function DashboardSalesTimeseries({
  scopeKey,
  from,
  to,
}: {
  scopeKey: string;
  from: string;
  to: string;
}) {
  const gradientId = `dash-rev-${useId().replace(/:/g, "")}`;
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
    void apiFetch<Response>(`/api/v1/dashboard/charts/sales-timeseries?${q}`, {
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

  if (loading) return <ChartCardSkeleton tall />;

  if (err) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        {err}
      </div>
    );
  }

  const chartData =
    data?.points.map((p, idx) => ({
      rowKey: `${p.date}-${idx}`,
      date: p.date.slice(5),
      revenue: p.revenue,
      saleCount: p.saleCount,
    })) ?? [];

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        Ingresos por día
      </h3>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        Suma de líneas de venta (precio × cantidad registrados).
      </p>
      {chartData.length === 0 ? (
        <p className="mt-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
          Sin ventas en el periodo.
        </p>
      ) : (
        <div
          key={`rc-ts-${scopeKey}-${from}-${to}`}
          className="mt-4 h-[280px] w-full min-w-0"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgb(99 102 241)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="rgb(99 102 241)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-zinc-200 dark:stroke-zinc-700" />
              <XAxis
                dataKey="date"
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
                formatter={(value, name) => {
                  if (name === "revenue")
                    return [formatMoney(Number(value ?? 0)), "Ingresos"];
                  return [formatCompact(Number(value ?? 0)), "Ventas"];
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="revenue"
                stroke="rgb(99 102 241)"
                fill={`url(#${gradientId})`}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
