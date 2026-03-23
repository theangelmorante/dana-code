# dana-frontend

Next.js **App Router** application with **Tailwind CSS v4** (CSS-first config in `src/app/globals.css`). **Home** is `/` (signed-in shell); **`src/proxy.ts`** (Next 16 proxy) redirects anonymous users to `/login`, keeps `/login` + `/register` public, y con sesión en **localhost sin subdominio** redirige a **`/select-tenant`** hasta que el usuario abra un subdominio de negocio (`*.localhost`). Session uses **HttpOnly cookies** (for the proxy) plus **localStorage** Bearer token, `dana_business_id`, y preferencias de tienda para las cabeceras API.

**Source**: [`dana-frontend/`](../dana-frontend/)

## Responsibilities

- Browser UI for DANA MVP.
- Call backend with `Authorization`, **`x-tenant-slug`** (desde el hostname), **`x-business-id`**, y cabeceras de tienda cuando apliquen (see `@dana/shared` / `api-client.ts`).
- Keep deployment-friendly env via `NEXT_PUBLIC_*`.

## Key files

| Path | Role |
|------|------|
| `src/proxy.ts` | Auth gate + sin subdominio → `/select-tenant` (excepto esa ruta y públicas) |
| `src/lib/tenant-host.ts` | Slug desde hostname; URLs por negocio |
| `src/lib/workspace-types.ts` | Tipos de `GET /me/context` (p. ej. `membershipRole`) |
| `src/lib/workspace-access.ts` | Reglas de UI: `canSeeStoresList`, `canManageStores`, `canCreateStore`, `canSeeStorePage`, `canManageProducts` (OWNER/MANAGER/admin) |
| `src/lib/workspace-context.tsx` | `WorkspaceProvider` + `useWorkspace`: un solo fetch de contexto para barra y menú |
| `src/components/shell/TenantWorkspaceBar.tsx` | Nombre de negocio + selector de tienda (consume `useWorkspace`) |
| `src/lib/navigation/config.ts` | `buildMainNavigation(workspace, { loading })`: **Tienda** (`/store`) y **Tiendas** (`/stores`) condicionales |
| `src/lib/navigation/icon-names.ts` | IDs de iconos; añade aquí y el glifo en `NavGlyph.tsx` |
| `src/components/shell/NavGlyph.tsx` | SVGs del menú |
| `src/components/shell/AppShell.tsx` | Layout responsive + drawer hamburguesa (izquierda) |
| `src/app/(protected)/layout.tsx` | `WorkspaceProvider` envuelve `AppShell` |
| `src/app/(protected)/page.tsx` | Inicio (server) + `home-page-client.tsx` (dashboard: KPIs, Recharts, modal de vendedores) |
| `src/app/(protected)/store/page.tsx` | **Tienda**: detalle de la tienda seleccionada en el header + mismos widgets de dashboard; editar/eliminar según rol |
| `src/app/(protected)/stores/page.tsx` | **Tiendas**: cards paginadas (`GET /stores?page=&pageSize=`), alta si el rol permite, clic → `setStoreContext` + `/store` |
| `src/components/store/StoreDashboardSection.tsx` | Bloque reutilizable de widgets de dashboard (misma composición que inicio) |
| `src/components/dashboard/*` | Widgets con `apiFetch` independiente y skeletons; ver `GET /api/v1/dashboard/*` en doc del backend |
| `src/hooks/use-dashboard-refresh-key.ts` | `useDashboardScopeKey`: refetch al cambiar tienda (`dana-store-context`); `setSession` también dispara el evento tras login |
| `src/app/(protected)/select-tenant/page.tsx` | Solo **admin de plataforma**: lista de negocios; el resto se redirige al primer negocio |
| `src/app/(protected)/products/page.tsx` | Tabla paginada de productos en alcance de tienda; alta y eliminar si `canManageProducts` |
| `src/app/(protected)/products/[productId]/page.tsx` | Detalle: datos, galería (URLs), métricas y ventas vía `GET /products/:id/analytics` |
| `src/app/(protected)/inventory/page.tsx` | Inventario (enlazado al menú) |
| `src/app/api/auth/session/route.ts` | POST: set HttpOnly session cookies after login |
| `src/app/api/auth/logout/route.ts` | POST: clear session cookies |
| `src/app/(auth)/login/page.tsx` | Email/password; syncs cookies + `localStorage` |
| `src/lib/api-client.ts` | `apiFetch` with Bearer + slug + business + store headers |
| `src/lib/session.ts` | `localStorage` + `commitServerSession` / `logoutClient` |
| `next.config.ts` | `transpilePackages: ["@dana/shared"]`, `turbopack.root` for monorepo |

## Environment

Copy [`dana-frontend/.env.example`](../dana-frontend/.env.example) to `.env.local`.

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Backend origin (default `http://localhost:3001`) |
| `NEXT_PUBLIC_ROOT_HOST` | Host:puerto base para enlaces multi-tenant (p. ej. `localhost:3000`) |
| `NEXT_PUBLIC_COOKIE_DOMAIN` | Opcional (p. ej. `.localhost`) para cookie en subdominios |

## Styling

- Tailwind v4: `@import "tailwindcss"` and `@theme` in `globals.css`.
- Fonts: Geist (see `layout.tsx`).

## Cognito vs dev login

Canonical explanation: [`dana-frontend/COGNITO.md`](../dana-frontend/COGNITO.md). The app login is **email + password** against the backend; Cognito applies in production as documented there.

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Next dev server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint (Next config) |

## Related docs

- [Local development](local-development.md)
- [Security & multi-tenancy](security-and-multitenancy.md)
