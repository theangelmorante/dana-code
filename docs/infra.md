# infra (AWS CDK)

Infrastructure as code for a **cost-aware MVP**: **VPC** (no NAT gateways), **RDS PostgreSQL** (`db.t4g.micro`) in **public subnets**, **Cognito** User Pool + app client, **HTTP API** (API Gateway v2), **SSM** parameter for database URL placeholder, and a **placeholder Lambda** (returns 501) until you deploy the real Nest bundle.

**Source**: [`infra/`](../infra/)

> **Security note**: Public subnets + publicly accessible RDS are **not** production best practice. Use private subnets + NAT or VPC endpoints and tighten security groups before production.

## Prerequisites

- AWS CLI configured (`aws configure` or SSO)
- CDK bootstrap once per account/region:

```bash
npx aws-cdk bootstrap aws://ACCOUNT_ID/REGION
```

## Commands

```bash
cd infra
pnpm install
pnpm exec cdk synth
pnpm exec cdk deploy
```

## Stack outputs (typical)

- **HttpApiUrl** — API Gateway base URL; frontend `NEXT_PUBLIC_API_URL`.
- **UserPoolId**, **UserPoolClientId**, **CognitoIssuer** — Cognito integration.
- **DatabaseEndpoint**, **DatabaseSecretArn** — build `DATABASE_URL` for Prisma.
- **DatabaseUrlParameterName** — SSM parameter to update with the real connection string.

## After deploy

1. Build `DATABASE_URL` from Secrets Manager + endpoint (see [`infra/README.md`](../infra/README.md) for steps).
2. Update SSM `/dana/database-url` (or your parameter name from outputs).
3. Run `pnpm exec prisma migrate deploy` from `dana-backend` against RDS.
4. Replace the **placeholder Lambda** with the packaged NestJS app (`nest build`, `prisma generate`, include `.prisma` in artifact or use a container image).
5. Point API Gateway integration to the new function; set env: `DATABASE_URL` (or read SSM at runtime), `COGNITO_ISSUER`, `COGNITO_CLIENT_ID`.

## Cost

- Omitting **NAT gateways** avoids ~$32/month each; trade-off is the public subnet layout documented above.
- Enable **AWS Budgets** and **CloudWatch** alarms for RDS and Lambda.

## Related docs

- Package [README](../infra/README.md) (deploy checklist)
- [Architecture & data](architecture-and-data.md)
- [Local development](local-development.md) (contrast with AWS env)
