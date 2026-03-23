# Security & multi-tenancy

## Principles

1. **Tenant-scoped requests** identify the business with **`x-tenant-slug`** (`HEADER_TENANT_SLUG` in `@dana/shared`). El API en dev suele recibir el host del front en otro puerto, así que el slug no se infiere del `Host` del API; el cliente lo envía explícitamente. Opcionalmente **`X-Forwarded-Host`** puede usarse detrás de un reverse proxy para el mismo flujo.
2. **`TenantSlugGuard`** (global, tras JWT) resuelve slug → `businessId`, valida membresía (o `isSystemAdmin`), y fija CLS `tenantId`. Si el cliente envía **`x-business-id`**, debe coincidir con el negocio resuelto.
3. **Membership is enforced** antes de operar en datos del tenant (`TenantGuard` comprueba CLS + membresía; `BusinessMembership` con estado `ACTIVE`).
4. **Alcance de tienda** (`inventory`, `analytics/reorder-suggestion`): cabeceras **`x-store-id`** o **`x-store-scope: all`** (mutuamente excluyentes). `StoreContextGuard` calcula las tiendas permitidas según rol y tabla **`StoreUserAccess`**: **OWNER** y **admin de plataforma** ven todas las tiendas del negocio; **MANAGER/STAFF** solo las filas explícitas (sin filas → sin tiendas).
5. **Prisma tenant extension** añade filtros por negocio cuando CLS tiene `tenantId`. El listado de inventario filtra por CLS `storeFilterIds` (derivado del guard de tienda).
6. **`canSelectAllStores`** (expuesto en `GET /me/context`): admin y OWNER siempre; MANAGER/STAFF solo si tienen **más de una** tienda en `StoreUserAccess` (necesario para usar `x-store-scope: all`).
7. **RLS** sigue siendo opcional (ver `PrismaService.withTenantRls` y `optional-rls.sql`).

## Authentication

### Production (Cognito)

- Backend: `COGNITO_ISSUER`, `COGNITO_CLIENT_ID`; JWT validated with JWKS (`jwt.strategy.ts`).
- Tokens must include `sub`; email is used when present to upsert `User`.

### Local development (email / password)

- `POST /api/v1/auth/login` and `POST /api/v1/auth/register` issue HS256 access tokens signed with `JWT_DEV_SECRET` (same secret the API uses to validate them).
- Users need `passwordHash` in the database (register via API or run `pnpm db:seed` for demo accounts).
- Optional: you can still paste a manually signed HS256 JWT (see [local-development.md](local-development.md)) for flows that do not use the password endpoints.

## Authorization layers

| Layer | Mechanism |
|-------|-----------|
| Global JWT | `JwtAuthGuard` (skips `@Public()` routes, e.g. health) |
| Tenant slug | `TenantSlugGuard` reads `x-tenant-slug`, sets CLS `tenantId` (omit on `@SkipTenantSlug()` o `@Public()`) |
| Tenant route guard | `TenantGuard` exige CLS `tenantId` y valida `x-business-id` si viene |
| Store scope | `StoreContextGuard` en inventario y analítica |
| ORM scoping | `PrismaService.tenant` client extension filters by tenant when CLS is set |
| System admin | `isSystemAdmin` puede resolver cualquier slug sin membresía (usar con cuidado; auditar en prod) |

## API conventions

- **Public**: `GET /api/v1/health` (no auth), `GET /api/v1/public/tenants/:slug` (comprueba que el slug existe).
- **Authenticated, sin slug obligatorio**: `GET /api/v1/me`, `GET /api/v1/me/context` (incluye `isSystemAdmin`), `GET/POST /api/v1/businesses` (listado/alta; `@SkipTenantSlug()`). La UI de **elegir negocio** (`/select-tenant`) está pensada solo para **admin de plataforma**; el resto de usuarios debe usar el subdominio de su negocio.
- **Tenant-scoped**: `x-tenant-slug` + `TenantGuard` — e.g. `stores`, `products`, `businesses/current`.
- **Tenant + tienda**: `inventory/*`, `analytics/reorder-suggestion` — además `x-store-id` o `x-store-scope: all` según reglas anteriores.

## Secrets

- Never commit `.env` files. Use `.env.example` as a template.
- In AWS, prefer **SSM Parameter Store** and **Secrets Manager** (see [infra.md](infra.md)).
