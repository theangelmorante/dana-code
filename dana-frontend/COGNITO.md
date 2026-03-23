# Cognito authentication (production)

1. Create an **Amazon Cognito User Pool** and an **app client** (no secret for SPA).
2. Configure hosted UI or your own sign-in UI using the **OIDC** / Cognito endpoints.
3. The frontend should send the **ID token** (or access token if it contains `sub` and matches pool config) as `Authorization: Bearer <token>` to the API.
4. Set backend environment variables:
   - `COGNITO_ISSUER` — e.g. `https://cognito-idp.<region>.amazonaws.com/<userPoolId>`
   - `COGNITO_CLIENT_ID` — app client id (JWT `aud` claim)
5. Remove `JWT_DEV_SECRET` in production so the API uses JWKS validation only.

## Local development (no Cognito)

1. Set `JWT_DEV_SECRET` in `dana-backend/.env`.
2. **Preferred:** use the app **Sign in** with email and password (`POST /api/v1/auth/login`); register at `/register` or use seeded demo users after `pnpm db:seed` in `dana-backend`.
3. **Alternative:** sign an HS256 JWT with payload at minimum `{ "sub": "<user-id>", "email": "you@example.com" }` and use advanced dev login if you still need to paste a token + business id.

Generate a manual dev token with `dana-backend/scripts/sign-dev-jwt.cjs` if needed.

## Tenant header

All tenant-scoped API routes require header `x-business-id` (see `@dana/shared` constant `HEADER_BUSINESS_ID`). The demo dashboard stores this next to the token after login.
