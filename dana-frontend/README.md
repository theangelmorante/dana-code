# DANA Web (Next.js)

**Documentation**: [docs/dana-frontend.md](../docs/dana-frontend.md) (full guide).

DANA frontend: **App Router**, **Tailwind CSS v4**, session + API client for the NestJS backend.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Development server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |

From the monorepo root: `pnpm --filter dana-frontend dev`.

## Environment

Copy `.env.example` to `.env.local`. See [docs/local-development.md](../docs/local-development.md).

## Cognito vs development login

See [COGNITO.md](./COGNITO.md) and [docs/security-and-multitenancy.md](../docs/security-and-multitenancy.md).

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
