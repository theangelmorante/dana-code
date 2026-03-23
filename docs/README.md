# DANA documentation

Central documentation for the **DANA** (Data as Natural Admin) monorepo. All technical docs are written in **English** to match the codebase.

## Index

| Document | Description |
|----------|-------------|
| [Architecture & data model](architecture-and-data.md) | High-level diagram, domain model, multi-tenancy |
| [Security & multi-tenancy](security-and-multitenancy.md) | Auth, tenant guards, Prisma scoping, RLS notes |
| [Local development](local-development.md) | Docker, env files, dev JWT, common workflows |
| [dana-backend](dana-backend.md) | NestJS API, Prisma, scripts, API surface |
| [dana-frontend](dana-frontend.md) | Next.js App Router, Tailwind, session, env |
| [dana-analytics](dana-analytics.md) | Contracts, stubs, future ML/AI integration |
| [packages/shared](packages-shared.md) | `@dana/shared` workspace package |
| [infra](infra.md) | AWS CDK, deploy, post-deploy checklist, cost |
| [Operations](operations.md) | Migrations, CI hints, troubleshooting |

## Repository layout

```
dana-backend/      # NestJS + Prisma + PostgreSQL
dana-frontend/     # Next.js + Tailwind v4
dana-analytics/    # TypeScript contracts & stubs (no AWS runtime)
packages/shared/   # Shared constants & enums
infra/             # AWS CDK application
docs/              # This folder
```

## Quick links

- Root [README](../README.md) — shortest path to run the stack locally  
- Backend [README](../dana-backend/README.md) — command cheat sheet  
- Infra [README](../infra/README.md) — CDK deploy (duplicated detail in [infra.md](infra.md))  
- Frontend [COGNITO.md](../dana-frontend/COGNITO.md) — Cognito vs dev JWT  
