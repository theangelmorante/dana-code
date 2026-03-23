-- Optional Row Level Security (not applied by default).
-- Enabling this requires EVERY database access to run inside a transaction that executes:
--   SELECT set_config('app.tenant_id', '<uuid>', true);
-- Standard Prisma request handlers do not do this unless you wrap calls in PrismaService.withTenantRls().
-- Use this file only if you adopt a transactional-per-request or repository pattern with set_config.

-- See prisma/optional-rls.sql in repo history or team docs when ready to enforce at DB layer.
