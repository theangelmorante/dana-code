# Operations

## Database migrations

- **Source of truth**: `dana-backend/prisma/migrations/`.
- **Development**: `cd dana-backend && pnpm exec prisma migrate dev` (creates migrations from schema changes).
- **CI / production**: `pnpm exec prisma migrate deploy` with `DATABASE_URL` set.

Never apply ad-hoc SQL in production without a matching migration file (except approved DBA procedures).

## Row Level Security (RLS)

Optional PostgreSQL RLS is documented in `dana-backend/prisma/optional-rls.sql`. Enabling RLS **without** wrapping all access in transactions that call `set_config('app.tenant_id', ...)` will **deny or break** normal Prisma usage. Coordinate with [security-and-multitenancy.md](security-and-multitenancy.md) before enabling.

## Testing

- Backend: `cd dana-backend && pnpm test` (Jest; includes tenant guard unit tests).
- Frontend: `pnpm --filter dana-frontend lint` (as configured in package).

## CI (suggested)

GitHub Actions (free tier for public repos) or equivalent:

1. `pnpm install`
2. `pnpm build`
3. `pnpm --filter dana-backend test`
4. Optionally run `prisma migrate deploy` against a throwaway test database in integration pipelines.

## Troubleshooting

| Issue | Checks |
|-------|--------|
| `401` from API | Bearer token missing/invalid; Cognito issuer/audience mismatch; dev secret mismatch |
| `403` on tenant routes | User not a member of `x-business-id` business; membership not `ACTIVE` |
| `400` missing tenant | `x-business-id` not sent on routes protected by `TenantGuard` |
| Prisma connection errors | `DATABASE_URL`, network from Lambda to RDS (SG, VPC, public accessibility) |
| Next.js wrong workspace root | `turbopack.root` in `dana-frontend/next.config.ts` |
| `Cannot find module .../dist/main` on `pnpm dev` | Dev now uses `tsx watch src/main.ts` (no `dist/`). If you still use `nest start --watch`, run `nest build` first or use `pnpm dev:nest` after a successful build. |

## Logs

- **Local**: Nest logs to stdout; Next to stdout.
- **AWS**: CloudWatch Logs for Lambda; set retention to save cost (CDK stack uses short retention for the placeholder function).
