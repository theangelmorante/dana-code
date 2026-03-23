# DANA AWS infrastructure (CDK)

**Documentation**: [docs/infra.md](../docs/infra.md) (full guide).

Deploys a **cost-aware MVP**: HTTP API (API Gateway v2), **placeholder** Lambda, **Cognito** User Pool + app client, **RDS PostgreSQL** (`db.t4g.micro`) in **public subnets** (no NAT gateways). **Not** production-hardened: add private subnets, NAT, and least-privilege before going live.

## Prerequisites

- AWS CLI configured (`aws configure` or SSO)
- Node 20+, `pnpm` / `npm`
- Bootstrap CDK once per account/region:

```bash
npx aws-cdk bootstrap aws://ACCOUNT_ID/REGION
```

## Install & synth

```bash
cd infra
pnpm install
pnpm exec cdk synth
```

## Deploy

```bash
pnpm exec cdk deploy
```

## After deploy

1. **Database URL**: Read username/password from **Secrets Manager** (`DatabaseSecretArn` output). Build  
   `postgresql://USER:PASSWORD@HOST:5432/dana?schema=public` using `DatabaseEndpoint` output.
2. Update SSM parameter `/dana/database-url` (see `DatabaseUrlParameterName` output) with the real URL.
3. From `dana-backend`, run migrations against RDS:

   ```bash
   DATABASE_URL="postgresql://..." pnpm exec prisma migrate deploy
   ```

4. **Replace placeholder Lambda** with the NestJS bundle:
   - Build `dana-backend` (`nest build`, `prisma generate`).
   - Package `dist`, `node_modules` (including `.prisma`), or use a **Docker** Lambda image.
   - Point API Gateway integration at the new function and set env vars: `DATABASE_URL` (or read SSM), `COGNITO_ISSUER`, `COGNITO_CLIENT_ID`.

5. **Frontend**: Set `NEXT_PUBLIC_API_URL` to the `HttpApiUrl` output (API Gateway base URL).

## Cognito

Use outputs `UserPoolId`, `UserPoolClientId`, `CognitoIssuer` in the frontend (Amplify / Hosted UI / custom OIDC) and backend validation (already wired for issuer + audience).

## Cost notes

- **NAT gateways** are omitted to avoid ~$32/mo each; RDS + Lambda use **public** subnets with security groups — acceptable only for early MVP.
- Enable **AWS Budgets** and **CloudWatch** alarms on RDS storage and Lambda errors.
