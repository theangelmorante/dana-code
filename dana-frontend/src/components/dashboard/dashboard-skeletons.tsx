"use client";

export function KpiCardSkeleton() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="h-3 w-24 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
      <div className="mt-4 h-9 w-16 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
    </div>
  );
}

export function ChartCardSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div
      className={`rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 ${tall ? "min-h-[320px]" : "min-h-[280px]"}`}
    >
      <div className="mb-4 h-4 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
      <div
        className={`w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800 ${tall ? "h-[240px]" : "h-[200px]"}`}
      />
    </div>
  );
}

export function ListCardSkeleton() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 h-4 w-48 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="flex gap-3 border-b border-zinc-100 pb-3 last:border-0 dark:border-zinc-800"
          >
            <div className="h-4 w-6 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/4 max-w-[200px] animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
              <div className="h-3 w-20 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
