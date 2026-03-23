-- AlterTable
ALTER TABLE "sales" ADD COLUMN "sold_by_user_id" UUID;

-- AlterTable
ALTER TABLE "sale_lines" ADD COLUMN "unit_cost_at_sale" DECIMAL(12,4);

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_sold_by_user_id_fkey" FOREIGN KEY ("sold_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "sales_sold_by_user_id_idx" ON "sales"("sold_by_user_id");

-- CreateIndex
CREATE INDEX "sales_sold_by_user_id_sold_at_idx" ON "sales"("sold_by_user_id", "sold_at");
