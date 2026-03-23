-- CreateTable
CREATE TABLE "measure_units" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "symbol" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "measure_units_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "measure_units_code_key" ON "measure_units"("code");

-- Seed reference units (stable codes for app logic)
INSERT INTO "measure_units" ("id", "code", "label", "symbol", "created_at") VALUES
    ('a0000001-0000-4000-8000-000000000001', 'UNIT', 'Unit', 'ea', CURRENT_TIMESTAMP),
    ('a0000001-0000-4000-8000-000000000002', 'G', 'Gram', 'g', CURRENT_TIMESTAMP),
    ('a0000001-0000-4000-8000-000000000003', 'KG', 'Kilogram', 'kg', CURRENT_TIMESTAMP),
    ('a0000001-0000-4000-8000-000000000004', 'L', 'Liter', 'L', CURRENT_TIMESTAMP),
    ('a0000001-0000-4000-8000-000000000005', 'ML', 'Milliliter', 'mL', CURRENT_TIMESTAMP),
    ('a0000001-0000-4000-8000-000000000006', 'OZ', 'Ounce', 'oz', CURRENT_TIMESTAMP),
    ('a0000001-0000-4000-8000-000000000007', 'LB', 'Pound', 'lb', CURRENT_TIMESTAMP);

-- AlterTable products: add nullable columns first
ALTER TABLE "products" ADD COLUMN     "purchase_price" DECIMAL(12,4),
ADD COLUMN     "sale_price" DECIMAL(12,4),
ADD COLUMN     "measure_unit_id" UUID;

UPDATE "products"
SET
    "sale_price" = COALESCE("sale_price", 0.01),
    "measure_unit_id" = COALESCE(
        "measure_unit_id",
        (SELECT "id" FROM "measure_units" WHERE "code" = 'UNIT' LIMIT 1)
    );

ALTER TABLE "products" ALTER COLUMN "sale_price" SET NOT NULL;
ALTER TABLE "products" ALTER COLUMN "measure_unit_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_measure_unit_id_fkey" FOREIGN KEY ("measure_unit_id") REFERENCES "measure_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable inventory_items
ALTER TABLE "inventory_items" ADD COLUMN     "display_name" TEXT,
ADD COLUMN     "sale_price_override" DECIMAL(12,4);

-- CreateTable sales
CREATE TABLE "sales" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "sold_at" TIMESTAMP(3) NOT NULL,
    "source" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_pkey" PRIMARY KEY ("id")
);

-- CreateTable sale_lines
CREATE TABLE "sale_lines" (
    "id" UUID NOT NULL,
    "sale_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_sale_price" DECIMAL(12,4) NOT NULL,

    CONSTRAINT "sale_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sales_store_id_sold_at_idx" ON "sales"("store_id", "sold_at");

-- CreateIndex
CREATE INDEX "sales_business_id_sold_at_idx" ON "sales"("business_id", "sold_at");

-- CreateIndex
CREATE INDEX "sale_lines_sale_id_idx" ON "sale_lines"("sale_id");

-- CreateIndex
CREATE INDEX "sale_lines_product_id_idx" ON "sale_lines"("product_id");

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable inventory_movements
ALTER TABLE "inventory_movements" ADD COLUMN     "sale_id" UUID;

-- CreateIndex
CREATE INDEX "inventory_movements_sale_id_idx" ON "inventory_movements"("sale_id");

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE SET NULL ON UPDATE CASCADE;
