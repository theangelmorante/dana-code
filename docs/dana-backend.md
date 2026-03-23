# dana-backend

NestJS HTTP API for DANA: **authentication**, **multi-tenant business logic**, **Prisma** access to PostgreSQL, and a **Lambda** entrypoint for AWS.

**Source**: [`dana-backend/`](../dana-backend/)

## Responsibilities

- Expose REST endpoints under global prefix **`/api/v1`**.
- Validate JWTs (Cognito JWKS or dev HS256).
- Enforce **tenant isolation** via `TenantGuard`, CLS, and Prisma extension (`PrismaService.tenant` vs `PrismaService.raw`).
- Persist domain data via **Prisma**; migrations are the only approved schema change path in production.

## Key directories

| Path | Role |
|------|------|
| `src/modules/auth` | Passport JWT strategy |
| `src/modules/users` | `GET /me`, `GET /me/context` (negocios + tiendas del slug actual + `membershipRole` del tenant) |
| `src/modules/public` | `GET /public/tenants/:slug` (branding / validación de slug) |
| `src/modules/businesses` | List/create businesses; `GET /businesses/current` (tenant) |
| `src/modules/stores` | Tiendas con `TenantGuard`: listado paginado, CRUD por id y autorización OWNER / admin de plataforma para mutaciones |
| `src/modules/products` | Catálogo: listado/detalle/analytics por alcance de tienda (`StoreContextGuard`); mutaciones solo OWNER/MANAGER/admin; modelo `ProductImage` |
| `src/modules/inventory` | Items + movements; movimientos pueden enlazar `saleId` |
| `scripts/fixtures/` | CLI opcional: `pnpm db:fixture:products` / `db:fixture:sales` |
| `src/modules/analytics` | Stub integration with `dana-analytics` |
| `src/modules/dashboard` | KPIs y gráficas por tienda(s) (`TenantGuard` + `StoreContextGuard`) |
| `src/modules/health` | `@Public()` health check |
| `src/common/guards` | `JwtAuthGuard`, `TenantSlugGuard`, `TenantGuard`, `StoreContextGuard` |
| `src/common/services` | `StoreAccessService` (OWNER vs `StoreUserAccess` para MANAGER/STAFF) |
| `src/database` | `PrismaService`, tenant Prisma extension |
| `prisma/` | `schema.prisma`, `migrations/`, `optional-rls.sql` |
| `src/lambda.ts` | AWS Lambda + `serverless-express` |

## Environment variables

See [`dana-backend/.env.example`](../dana-backend/.env.example). Summary:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | HTTP port (default 3001) |
| `JWT_DEV_SECRET` | HS256 secret for local dev (omit when using Cognito-only) |
| `COGNITO_ISSUER` | Cognito issuer URL |
| `COGNITO_CLIENT_ID` | App client ID (JWT audience) |

## Database seed (development)

`pnpm db:seed` runs [`prisma/seed.ts`](../dana-backend/prisma/seed.ts): **Central Perk** y **Comic Center** con usuarios, tiendas, **`measure_units`** (catálogo de unidades), productos con **`purchasePrice` / `salePrice` / `measureUnit`**, **`product_images`** (URLs de ejemplo en algunos productos), inventario (con un override de nombre/precio de ejemplo), `inventory_movements` y `StoreUserAccess`. **Borra** el dominio previo.

- Opcional: `DANA_SEED_SAMPLE_SALES=true` genera ventas de demo adicionales con **`soldByUserId`** y **`unitCostAtSale`** en cada línea (útil para el dashboard).
- Blocked when `NODE_ENV=production` unless `DANA_ALLOW_SEED=true`.
- For dev JWTs, set payload `sub` to a user’s `cognito_sub` (e.g. `seed-friends-monica`).

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Dev server (`tsx watch src/main.ts` — avoids `dist/` watch race) |
| `pnpm dev:nest` | `nest build` + `nest start --watch` (classic `dist/` flow) |
| `pnpm build` | `nest build` + `prisma generate` |
| `pnpm test` | Jest |
| `pnpm exec prisma migrate dev` | Create/apply migrations (development) |
| `pnpm exec prisma migrate deploy` | Apply migrations (CI/production) |
| `pnpm db:seed` | Dev seed (themed demo data) |
| `pnpm db:fixture:products` | Productos + stock aleatorio por negocio/tiendas (`tsx scripts/fixtures/run.ts products --help`) |
| `pnpm db:fixture:sales` | Ventas aleatorias `Sale`/`SaleLine` + movimientos (`… sales --help`) |

**Modelo de venta:** `Sale` (cabecera por tienda, `soldAt`, opcional **`soldByUserId`**) y `SaleLine` con **`unitSalePrice`** (precio de venta registrado) y **`unitCostAtSale`** (coste unitario al momento de la venta, para margen histórico). El precio efectivo de venta en fixtures sigue siendo override en `InventoryItem` si existe, si no `Product.salePrice`. En producción los fixtures exigen `DANA_ALLOW_FIXTURES=true`.

## Stores (`/api/v1/stores`)

Todos los endpoints exigen JWT, `x-tenant-slug` y `x-business-id` (`TenantGuard`).

| Método y ruta | Descripción |
|---------------|-------------|
| `GET /stores?page=&pageSize=` | Listado paginado de tiendas accesibles al usuario. Query: `page` (≥1, default 1), `pageSize` (1–50, default 12). Respuesta: `{ items, total, page, pageSize }`. |
| `GET /stores/:id` | Detalle si el id está en el alcance del usuario. |
| `POST /stores` | Crear tienda. Solo **OWNER** del negocio o **admin de plataforma**. |
| `PATCH /stores/:id` | Actualizar campos opcionales (`name`, `addressLine1`, `city`, `countryCode`, `latitude`, `longitude`). Misma autorización que POST. |
| `DELETE /stores/:id` | Borrado en cascada según esquema Prisma. Misma autorización que POST. |

## Products (`/api/v1/products`)

JWT, `x-tenant-slug` y `x-business-id` en todas las rutas. Las rutas marcadas con **store** exigen además **`x-store-id`** o **`x-store-scope: all`** (`StoreContextGuard`), igual que el dashboard.

| Método y ruta | Store | Descripción |
|---------------|-------|-------------|
| `GET /products?page=&pageSize=` | Sí | Productos con `InventoryItem` en las tiendas del alcance; paginación (1–50, default 20). Respuesta: `{ items, total, page, pageSize }` (items con `quantityOnHand` agregado, `primaryImageUrl`, `measureUnit`). |
| `GET /products/:id` | Sí | Detalle + `images` ordenadas; 404 si el producto no tiene stock en el alcance. |
| `GET /products/:id/analytics` | Sí | Query: `from`, `to` (YYYY-MM-DD), `recentLimit` (1–100, default 25). Incluye `profitInPeriod`, `recentSales`, `sellers` en el periodo y tiendas del alcance. |
| `POST /products` | No | Crear producto en el catálogo del tenant. Solo **admin de plataforma**, **OWNER** o **MANAGER**. |
| `PATCH /products/:id` | No | Actualizar catálogo. Misma autorización. |
| `DELETE /products/:id` | No | Eliminar si no hay líneas de venta; si hay historial, **409**. Misma autorización. |
| `POST /products/:id/images` | No | Body `{ url, sortOrder? }` (URL absoluta). Misma autorización. |
| `DELETE /products/:id/images/:imageId` | No | Quitar imagen. Misma autorización. |

## Contexto de workspace (`GET /api/v1/me/context`)

Incluye en `currentTenant`, además de `stores` y `canSelectAllStores`, el campo **`membershipRole`**: `OWNER` \| `MANAGER` \| `STAFF` \| `null` (null para admin de plataforma sin membresía en ese negocio; la UI lo trata como permisos de dueño).

## Dashboard API (`/api/v1/dashboard`)

Todos los endpoints exigen JWT, **`x-tenant-slug`**, y **`x-store-id`** o **`x-store-scope: all`** (misma semántica que inventario). Query opcional **`from`** / **`to`** (fecha `YYYY-MM-DD`, UTC); si faltan, el periodo por defecto es **últimos 90 días**.

| Método y ruta | Respuesta (resumen) |
|---------------|---------------------|
| `GET .../kpis/team` | `{ staffCount, managerCount }` — usuarios ACTIVE con rol STAFF/MANAGER y `StoreUserAccess` a alguna tienda del alcance |
| `GET .../kpis/product-count` | `{ productCount }` — productos distintos con `InventoryItem` en el alcance |
| `GET .../charts/top-products-by-units` | Top 5 por unidades vendidas en el periodo |
| `GET .../charts/top-products-by-margin` | Top 5 por suma de `(unitSalePrice - COALESCE(unitCostAtSale,0)) × quantity` |
| `GET .../charts/sales-timeseries` | Puntos diarios: ingresos y número de ventas |
| `GET .../charts/revenue-by-store` | Ingresos agrupados por tienda |
| `GET .../sellers/ranking` | Lista ordenada de vendedores (`soldByUserId` no nulo) con ingresos y conteo de ventas |

## Related docs

- [Security & multi-tenancy](security-and-multitenancy.md)
- [Architecture & data](architecture-and-data.md)
- Package [README](../dana-backend/README.md) (short cheat sheet)
