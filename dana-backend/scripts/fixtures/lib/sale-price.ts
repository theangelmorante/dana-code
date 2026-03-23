import { Prisma } from "@prisma/client";

export function effectiveUnitSalePrice(
  salePriceOverride: Prisma.Decimal | null | undefined,
  productSalePrice: Prisma.Decimal,
): Prisma.Decimal {
  if (salePriceOverride != null) {
    return salePriceOverride;
  }
  return productSalePrice;
}
