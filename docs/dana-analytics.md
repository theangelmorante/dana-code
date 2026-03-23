# dana-analytics

TypeScript-only package: **contracts** (input/output types) and **stub implementations** for future predictive features (reorder suggestions, sales forecasts). **No AWS resources** and **no runtime cost** until you add workers, queues, or Bedrock.

**Source**: [`dana-analytics/`](../dana-analytics/)

## Responsibilities

- Define stable **interfaces** for analytics so `dana-backend` and future Lambdas can depend on types without pulling in ML frameworks.
- Provide **noop or trivial** implementations for MVP wiring tests.

## Exported API (conceptual)

- `SuggestReorderInput` / `SuggestReorderResult` + `suggestReorder()`
- `SalesForecastInput` / `SalesForecastPoint[]` + `forecastSales()`

See [`dana-analytics/src/index.ts`](../dana-analytics/src/index.ts).

## Integration today

- `dana-backend` exposes `GET /api/v1/analytics/reorder-suggestion` (tenant-scoped) which calls `suggestReorder()` — returns stub data.

## Future direction

- Move heavy work to **async jobs** (SQS + Lambda) or **Bedrock** with budget alarms.
- Optionally store features in **PostgreSQL** + **`pgvector`** for cheap similarity search.

## Commands

| Command | Description |
|---------|-------------|
| `pnpm build` | `tsc` → `dist/` |

## Related docs

- [Architecture & data](architecture-and-data.md)
- [infra](infra.md) (where future analytics compute might deploy)
