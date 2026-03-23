import type { PrismaClient } from "@prisma/client";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function resolveBusinessAndStores(
  prisma: PrismaClient,
  business: string,
  storesCsv: string | undefined,
): Promise<{ businessId: string; storeIds: string[] }> {
  const key = business.trim();
  const byId = UUID_RE.test(key);
  const b = byId
    ? await prisma.business.findUnique({ where: { id: key } })
    : await prisma.business.findFirst({
        where: { slug: key.toLowerCase() },
      });
  if (!b) {
    throw new Error(`Business not found: ${key}`);
  }

  let storeIds: string[];
  if (storesCsv?.trim()) {
    storeIds = storesCsv.split(",").map((s) => s.trim()).filter(Boolean);
    for (const id of storeIds) {
      const st = await prisma.store.findFirst({
        where: { id, businessId: b.id },
      });
      if (!st) {
        throw new Error(`Store ${id} is not part of this business`);
      }
    }
  } else {
    const stores = await prisma.store.findMany({
      where: { businessId: b.id },
      select: { id: true },
    });
    storeIds = stores.map((s) => s.id);
  }

  if (storeIds.length === 0) {
    throw new Error("No stores to target (create stores first)");
  }

  return { businessId: b.id, storeIds };
}
