# packages/shared (`@dana/shared`)

Small **workspace package** shared by frontend and backend: **constants** and **enums** to avoid string drift (e.g. tenant header name).

**Source**: [`packages/shared/`](../packages/shared/)

## Contents

- `BusinessMembershipRole`, `MembershipStatus` enums (string values align with Prisma enums where applicable).
- `HEADER_BUSINESS_ID` — canonical HTTP header name for the active business (tenant) id.

## Consumption

- **Backend**: dependency `"@dana/shared": "workspace:*"` in `dana-backend/package.json`; used in `TenantGuard` and consumers.
- **Frontend**: same workspace dependency; `api-client.ts` sets the header using `HEADER_BUSINESS_ID`.

## Build

```bash
pnpm --filter @dana/shared build
```

Outputs `dist/` with `.js` and `.d.ts`. Root `pnpm build` builds this package first.

## Related docs

- [Security & multi-tenancy](security-and-multitenancy.md)
