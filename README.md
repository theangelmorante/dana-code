# DANA (Data as Natural Admin)

Monorepo (pnpm) for the DANA MVP: **Next.js** frontend, **NestJS** API on **PostgreSQL**, **dana-analytics** stubs, shared types (`@dana/shared`), and **AWS CDK** in `infra/`.

## Documentation

Full documentation lives in **[`docs/`](docs/README.md)** (architecture, security, local dev, and per-package guides).

## Quick start (local)

1. **Postgres** (Docker):

   ```bash
   docker compose up -d
   ```

2. **Backend** — copy env and run migrations:

   ```bash
   cp dana-backend/.env.example dana-backend/.env
   cd dana-backend && pnpm exec prisma migrate deploy && pnpm dev
   ```

3. **Frontend**:

   ```bash
   cp dana-frontend/.env.example dana-frontend/.env.local
   pnpm --filter dana-frontend dev
   ```

4. **Seed demo data** (optional, local/dev — **erases** users/businesses and recreates themed data):

   ```bash
   cd dana-backend && pnpm db:seed
   ```

5. **Dev JWT** (when `JWT_DEV_SECRET` is set in `dana-backend/.env`):

   ```bash
   cd dana-backend
   JWT_DEV_SECRET=dana-dev-secret-change-in-prod node scripts/sign-dev-jwt.cjs "seed-friends-monica" "monica.geller@central-perk.seed"
   ```

   Use `sub` equal to a seeded user’s `cognito_sub` (e.g. `seed-friends-monica`) so `/api/v1/me` matches Monica. After seed, use a **business id** from `GET /api/v1/me` with header `x-business-id` on tenant routes.

## Packages

| Path | Role |
|------|------|
| `dana-frontend` | Next.js App Router + Tailwind v4 |
| `dana-backend` | NestJS API, Prisma, Cognito or HS256 dev JWT |
| `dana-analytics` | Typed contracts + no-op stubs (no AWS cost) |
| `packages/shared` | Shared constants (e.g. `HEADER_BUSINESS_ID`) |
| `infra` | AWS CDK — API Gateway, Cognito, RDS, placeholder Lambda |

## AWS deploy

See [docs/infra.md](docs/infra.md), [infra/README.md](infra/README.md), and [docs/architecture-and-data.md](docs/architecture-and-data.md). Cognito + frontend: [dana-frontend/COGNITO.md](dana-frontend/COGNITO.md).

## Scripts (root)

- `pnpm dev:backend` — Nest watch mode  
- `pnpm dev:frontend` — Next dev  
- `pnpm build` — build shared, analytics, backend, frontend  
