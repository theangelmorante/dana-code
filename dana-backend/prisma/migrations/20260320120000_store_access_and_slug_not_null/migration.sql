-- Backfill business slugs before NOT NULL
UPDATE "businesses"
SET "slug" = 'biz-' || replace("id"::text, '-', '')
WHERE "slug" IS NULL;

-- CreateTable
CREATE TABLE "store_user_accesses" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_user_accesses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "store_user_accesses_user_id_store_id_key" ON "store_user_accesses"("user_id", "store_id");

-- CreateIndex
CREATE INDEX "store_user_accesses_user_id_idx" ON "store_user_accesses"("user_id");

-- CreateIndex
CREATE INDEX "store_user_accesses_store_id_idx" ON "store_user_accesses"("store_id");

-- AddForeignKey
ALTER TABLE "store_user_accesses" ADD CONSTRAINT "store_user_accesses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_user_accesses" ADD CONSTRAINT "store_user_accesses_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "businesses" ALTER COLUMN "slug" SET NOT NULL;
