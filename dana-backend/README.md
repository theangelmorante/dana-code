# DANA API (NestJS)

**Documentation**: [docs/dana-backend.md](../docs/dana-backend.md) (full guide).

- **Auth**: `COGNITO_ISSUER` + `COGNITO_CLIENT_ID` (JWKS), or **`JWT_DEV_SECRET`** (HS256) for local dev.
- **Tenant**: Send **`x-tenant-slug`** on tenant-scoped routes (and optional matching **`x-business-id`**); `TenantSlugGuard` + `TenantGuard` set CLS for Prisma. Inventory/analytics/**dashboard** need **`x-store-id`** or **`x-store-scope: all`**.
- **Database**: Prisma + PostgreSQL; `prisma/migrations` is the source of truth. Optional **`pnpm db:fixture:products`** / **`db:fixture:sales`** for extra demo volume (`scripts/fixtures/`).
- **Lambda**: `src/lambda.ts` uses `@codegenie/serverless-express`; package and deploy via CDK or container (see `infra/README.md`).

## Environment

Copy `.env.example` to `.env`. Never commit real secrets.

## Commands

| Command | Description |
|--------|-------------|
| `pnpm dev` | Dev server via **`tsx watch`** (no `dist/` race; loads TS directly). Constructor deps use **`@Inject()`** because `tsx` does not emit `emitDecoratorMetadata` like `tsc` does. |
| `pnpm dev:nest` | Alternative: `nest build` then `nest start --watch` (uses `dist/`) |
| `pnpm build` | `nest build` + `prisma generate` |
| `pnpm test` | Jest (tenant guard tests) |
| `pnpm exec prisma migrate dev` | Create/apply migrations (dev) |
| `pnpm db:seed` | Dev-only seed (Friends + TBBT demo data; **wipes** domain tables) |
