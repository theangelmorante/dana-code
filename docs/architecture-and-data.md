# Architecture & data model

## Product intent

**DANA** targets small and medium businesses: a single system that understands **sales, products, inventory, stores, geography, history, suppliers**, and eventually **predictive** and **agent** workflows. The MVP focuses on a **maintainable** multi-tenant API and UI; heavy ML/IA lives behind `dana-analytics` later.

## High-level architecture

```mermaid
flowchart LR
  subgraph client [Client]
    Next[Next.js App Router]
  end
  subgraph aws [AWS MVP]
    APIGW[API Gateway HTTP API]
    Lambda[NestJS on Lambda]
    Cognito[Cognito User Pool]
    RDS[(RDS PostgreSQL)]
  end
  subgraph future [Future]
    Analytics[dana-analytics]
    Bedrock[Bedrock or workers]
  end
  Next --> Cognito
  Next --> APIGW
  APIGW --> Lambda
  Lambda --> RDS
  Analytics -.-> Bedrock
  Lambda -.-> Analytics
```

- **Frontend**: Next.js (latest stable in repo), Tailwind CSS v4, calls API with `Authorization: Bearer <token>` and tenant header where required.
- **Backend**: TypeScript, NestJS, Prisma ORM, PostgreSQL.
- **Auth**: Amazon Cognito (JWT via JWKS) in production; HS256 **dev** secret for local development.
- **Analytics package**: pure TypeScript; no AWS charges until you add workers, queues, or Bedrock.

## Tenant model

- The **tenant** is the **business** (`Business` row).
- Users link to businesses through **`BusinessMembership`** with roles: `OWNER`, `MANAGER`, `STAFF`.
- **System administrators** are modeled on **`User.isSystemAdmin`** (global; not scoped to a business by default).

## Core PostgreSQL entities (Prisma)

| Concept | Prisma model | Notes |
|---------|----------------|-------|
| User | `User` | `cognitoSub` for IdP subject; `isSystemAdmin` |
| Business | `Business` | Tenant root |
| Membership | `BusinessMembership` | `(userId, businessId)` unique; `role`, `status` |
| Store | `Store` | `businessId`; optional geo fields |
| Measure unit | `MeasureUnit` | Catálogo global (`code`, `label`); referenciado por `Product` |
| Product | `Product` | `businessId`; `salePrice`, `purchasePrice?`, `measureUnitId`; unique `(businessId, sku)` |
| Stock | `InventoryItem` | `(storeId, productId)`; `quantityOnHand`; opcional `displayName`, `salePriceOverride` (venta usa override → precio catálogo) |
| Sale | `Sale` | `businessId`, `storeId`, `soldAt` |
| Sale line | `SaleLine` | `quantity`, `unitSalePrice` (snapshot al vender) |
| Movements | `InventoryMovement` | Deltas; `saleId?` enlaza ventas generadas por fixtures/API futura |
| Audit | `AuditLog` | Optional operational audit |

Indexes and FKs are defined in [`dana-backend/prisma/schema.prisma`](../dana-backend/prisma/schema.prisma). Migrations live under `dana-backend/prisma/migrations/`.

## Future data / AI (not required for MVP)

- **PostgreSQL + `pgvector`**: embeddings and semantic search in the same database.
- **Amazon Bedrock**: on-demand models; call from workers or `dana-analytics` Lambdas with budget alarms.
- **SQS / SNS**: async prediction and batch jobs.

See [dana-analytics.md](dana-analytics.md) for how the repo prepares for this without adding cost today.
