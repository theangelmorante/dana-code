import {
  BusinessMembershipRole,
  InventoryMovementReason,
  MembershipStatus,
  Prisma,
  type PrismaClient,
} from "@prisma/client";
import { pickMany, randomInt } from "./lib/random";
import { resolveBusinessAndStores } from "./lib/resolve-context";
import { effectiveUnitSalePrice } from "./lib/sale-price";

async function pickSellerUserId(
  tx: Pick<PrismaClient, "businessMembership">,
  businessId: string,
  storeId: string,
): Promise<string | undefined> {
  const rows = await tx.businessMembership.findMany({
    where: {
      businessId,
      status: MembershipStatus.ACTIVE,
      role: { in: [BusinessMembershipRole.MANAGER, BusinessMembershipRole.STAFF] },
      user: {
        storeAccesses: { some: { storeId } },
      },
    },
    select: { userId: true },
    distinct: ["userId"],
  });
  if (rows.length === 0) return undefined;
  return rows[randomInt(0, rows.length - 1)]!.userId;
}

export type SalesFixtureOptions = {
  business: string;
  stores?: string;
  from?: Date;
  to?: Date;
  numSales: number;
  maxLinesPerSale: number;
};

export async function runSalesFixture(
  prisma: PrismaClient,
  opts: SalesFixtureOptions,
): Promise<void> {
  const { businessId, storeIds } = await resolveBusinessAndStores(
    prisma,
    opts.business,
    opts.stores,
  );

  const to = opts.to ?? new Date();
  const from =
    opts.from ?? new Date(to.getTime() - 365 * 24 * 60 * 60 * 1000);
  if (from.getTime() >= to.getTime()) {
    throw new Error("--from must be before --to");
  }

  let created = 0;
  for (let s = 0; s < opts.numSales; s++) {
    const storeId = storeIds[randomInt(0, storeIds.length - 1)]!;
    const soldAt = new Date(
      from.getTime() + Math.random() * (to.getTime() - from.getTime()),
    );

    const items = await prisma.inventoryItem.findMany({
      where: { storeId, quantityOnHand: { gt: 0 } },
      include: { product: true },
    });
    if (items.length === 0) {
      continue;
    }

    const lineCount = randomInt(
      1,
      Math.min(opts.maxLinesPerSale, items.length),
    );
    const picked = pickMany(items, lineCount);

    await prisma.$transaction(async (tx) => {
      const soldByUserId = await pickSellerUserId(tx, businessId, storeId);
      const sale = await tx.sale.create({
        data: {
          businessId,
          storeId,
          soldByUserId,
          soldAt,
          source: "fixture",
        },
      });

      for (const row of picked) {
        const maxQty = Math.min(row.quantityOnHand, 5);
        const qty = randomInt(1, Math.max(1, maxQty));
        const unitPrice = effectiveUnitSalePrice(
          row.salePriceOverride,
          row.product.salePrice,
        );
        const unitCostAtSale =
          row.product.purchasePrice ?? new Prisma.Decimal(0);

        await tx.saleLine.create({
          data: {
            saleId: sale.id,
            productId: row.productId,
            quantity: qty,
            unitSalePrice: unitPrice,
            unitCostAtSale,
          },
        });

        await tx.inventoryMovement.create({
          data: {
            storeId,
            productId: row.productId,
            delta: -qty,
            reason: InventoryMovementReason.SALE,
            saleId: sale.id,
            note: "fixture",
            createdAt: soldAt,
          },
        });

        await tx.inventoryItem.update({
          where: {
            storeId_productId: { storeId, productId: row.productId },
          },
          data: { quantityOnHand: { decrement: qty } },
        });
      }
    });
    created += 1;
  }

  console.log(
    `[fixtures] Created ${created} sale(s) (target ${opts.numSales}; skipped empty stores).`,
  );
}
