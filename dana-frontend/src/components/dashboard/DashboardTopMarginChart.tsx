"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api-client";
import { getStoredAccessToken } from "@/lib/session";
import { ChartCardSkeleton } from "./dashboard-skeletons";
import { formatMoney } from "./format-dashboard";

type Response = {
  period: { from: string; to: string };
  items: {
    productId: string;
    name: string;
    sku: string;
    margin: number;
    revenue: number;
  }[];
};

export function DashboardTopMarginChart({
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
    void apiFetch<Response>(
      `/api/v1/dashboard/charts/top-products-by-margin?${q}`,
      { accessToken: token },
    )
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
    data?.items.map((i, idx) => ({
      rowKey: `${i.productId}-${idx}`,
      label: i.name.length > 16 ? `${i.name.slice(0, 16)}…` : i.name,
      margin: i.margin,
      sku: i.sku,
    })) ?? [];

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        Top 5 — margen (histórico)
      </h3>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        Basado en precio de venta registrado y coste al momento de la venta (
        <code className="text-[10px]">unitCostAtSale</code>).
      </p>
      {chartData.length === 0 ? (
        <p className="mt-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
          Sin datos de margen en el periodo.
        </p>
      ) : (
        <div
          key={`rc-top-margin-${scopeKey}-${from}-${to}`}
          className="mt-4 h-[260px] w-full min-w-0"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-zinc-200 dark:stroke-zinc-700" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "currentColor" }}
                className="text-zinc-600 dark:text-zinc-400"
                interval={0}
                angle={-25}
                textAnchor="end"
                height={70}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "currentColor" }}
                className="text-zinc-600 dark:text-zinc-400"
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid rgb(228 228 231)",
                  fontSize: 12,
                }}
                formatter={(value) => [
                  formatMoney(Number(value ?? 0)),
                  "Margen",
                ]}
                labelFormatter={(_, payload) =>
                  (payload?.[0]?.payload as { sku?: string })?.sku
                    ? `SKU: ${(payload[0].payload as { sku: string }).sku}`
                    : ""
                }
              />
              <Bar
                dataKey="margin"
                name="Margen"
                fill="rgb(16 185 129)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
