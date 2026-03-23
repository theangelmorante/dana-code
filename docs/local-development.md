# Local development

## Prerequisites

- **Node.js** 20+
- **pnpm** (enable via `corepack enable` if needed)
- **Docker** (for PostgreSQL via `docker compose`)

## 1. Start PostgreSQL

From the repository root:

```bash
docker compose up -d
```

Default connection matches `dana-backend/.env.example` (`dana` / `dana` / database `dana` on port `5432`).

## 2. Backend

```bash
cp dana-backend/.env.example dana-backend/.env
cd dana-backend
pnpm install   # if not done at root
pnpm exec prisma migrate deploy
pnpm dev
```

API base URL: `http://localhost:3001` (or `PORT` from `.env`). Global prefix: `/api/v1`.

### Login (recomendado)

1. `JWT_DEV_SECRET` debe estar en `dana-backend/.env` (el backend firma y valida tokens HS256).
2. Tras `pnpm db:seed`, abre `http://localhost:3000`: si no hay sesión, te redirige a **`/login`**. Inicia sesión con las cuentas demo del seed o regístrate en `/register`.
3. Tras el login en **localhost sin subdominio**, el proxy te lleva a **`/select-tenant`** para elegir negocio; cada negocio vive en un subdominio (`http://central-perk.localhost:3000`, etc.). Los navegadores resuelven `*.localhost` al loopback.
4. El token vive en `localStorage` (cabecera `Authorization` hacia el API) y en **cookies HttpOnly**. El cliente envía **`x-tenant-slug`** (derivado del hostname) y **`x-business-id`** (sincronizado con el negocio actual); inventario y analítica usan **`x-store-id`** o **`x-store-scope: all`** (ver `docs/security-and-multitenancy.md`).

### Dev JWT manual (HS256, opcional)

Si necesitas un token sin contraseña:

1. Genera un token:

```bash
cd dana-backend
JWT_DEV_SECRET=your-secret node scripts/sign-dev-jwt.cjs "<stable-sub-id>" "you@example.com"
```

2. Crea un negocio: `POST /api/v1/businesses` con `Authorization: Bearer <token>` y JSON `{ "name": "My business" }` (el backend asigna un `slug` único si no lo envías).
3. En rutas con tenant envía **`x-tenant-slug`** (slug del negocio) y, si quieres defensa en profundidad, **`x-business-id`** coherente con ese slug.

## 3. Frontend

```bash
cp dana-frontend/.env.example dana-frontend/.env.local
pnpm --filter dana-frontend dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:3001` if the API is not on the default used by the client.

Opcional: `NEXT_PUBLIC_ROOT_HOST` (p. ej. `localhost:3000`) para construir URLs de subdominio desde la página **select-tenant**. **`NEXT_PUBLIC_COOKIE_DOMAIN=.localhost`** recomendado: comparte la sesión HttpOnly con el proxy y además establece una cookie legible por JS (`dana_access_client`) para que el Bearer hacia el API funcione en `*.localhost` (el `localStorage` no se comparte entre subdominios).

La página de **login** guarda `dana_access_token`, `dana_business_id` y preferencias de tienda (`dana_store_scope` / `dana_store_id`) en `localStorage` (ver `dana-frontend/src/lib/session.ts`).

## 4. Dev database seed (optional)

Populates **Friends** (Central Perk) and **The Big Bang Theory** (comic shop) demo data: platform admin, two businesses, stores, products, inventory, movement history, and **`StoreUserAccess`** (MANAGER/STAFF con acceso explícito a tiendas).

```bash
cd dana-backend
pnpm db:seed
```

- Refuses `NODE_ENV=production` unless `DANA_ALLOW_SEED=true`.
- **Wipes** existing `users`, `businesses`, and related rows before inserting (development only).

### Datos extra opcionales (fixtures)

Después del seed, puedes generar más productos/stock o ventas de prueba (solo dev; en producción hace falta `DANA_ALLOW_FIXTURES=true`):

```bash
cd dana-backend
pnpm db:fixture:products -- --business central-perk --count 15
pnpm db:fixture:sales -- --business central-perk --num-sales 80
pnpm exec tsx scripts/fixtures/run.ts products --help
pnpm exec tsx scripts/fixtures/run.ts sales --help
```

## 5. Workspace builds

From root:

```bash
pnpm build
```

Order: `@dana/shared` → `dana-analytics` → `dana-backend` → `dana-frontend`.

## 6. Cognito (optional local testing)

If you point the backend to real Cognito (`COGNITO_ISSUER`, `COGNITO_CLIENT_ID`), use an ID token from your pool as the Bearer token. Details: [`dana-frontend/COGNITO.md`](../dana-frontend/COGNITO.md).
