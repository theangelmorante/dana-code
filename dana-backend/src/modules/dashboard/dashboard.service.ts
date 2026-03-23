import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { Prisma } from "@prisma/client";
import {
  PrismaService,
  STORE_FILTER_IDS_CLS_KEY,
  TENANT_CLS_KEY,
} from "../../database/prisma.service";

function parseOptionalDate(
  value: string | undefined,
  endOfDay: boolean,
): Date | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new BadRequestException(`Invalid date: ${value}`);
  }
  if (endOfDay) {
    d.setUTCHours(23, 59, 59, 999);
  } else {
    d.setUTCHours(0, 0, 0, 0);
  }
  return d;
}

function defaultPeriod(): { from: Date; to: Date } {
  const to = new Date();
  to.setUTCHours(23, 59, 59, 999);
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 90);
  from.setUTCHours(0, 0, 0, 0);
  return { from, to };
}

function decToNumber(v: unknown): number {
  if (v === null || v === undefined) return 0;
  if (typeof v === "number") return v;
  if (typeof v === "string") return Number(v);
  if (typeof v === "object" && v !== null && "toString" in v) {
    return Number((v as { toString: () => string }).toString());
  }
  return Number(v);
}

@Injectable()
export class DashboardService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ClsService) private readonly cls: ClsService,
  ) {}

  private tenantId(): string {
    const id = this.cls.get<string | undefined>(TENANT_CLS_KEY);
    if (!id) throw new Error("Tenant context missing");
    return id;
  }

  private storeFilterIds(): string[] {
    const ids = this.cls.get<string[] | undefined>(STORE_FILTER_IDS_CLS_KEY);
    if (!ids?.length) throw new Error("Store filter context missing");
    return ids;
  }

  resolveSalePeriod(
    fromStr?: string,
    toStr?: string,
  ): { from: Date; to: Date } {
    const def = defaultPeriod();
    const from = parseOptionalDate(fromStr, false) ?? def.from;
    const to = parseOptionalDate(toStr, true) ?? def.to;
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("`from` must be before or equal to `to`");
    }
    return { from, to };
  }

  async teamKpis(): Promise<{ staffCount: number; managerCount: number }> {
    this.tenantId();
    const storeIds = this.storeFilterIds();

    const [staff, managers] = await Promise.all([
      this.prisma.tenant.businessMembership.findMany({
        where: {
          status: "ACTIVE",
          role: "STAFF",
          user: {
            storeAccesses: { some: { storeId: { in: storeIds } } },
          },
        },
        distinct: ["userId"],
        select: { userId: true },
      }),
      this.prisma.tenant.businessMembership.findMany({
        where: {
          status: "ACTIVE",
          role: "MANAGER",
          user: {
            storeAccesses: { some: { storeId: { in: storeIds } } },
          },
        },
        distinct: ["userId"],
        select: { userId: true },
      }),
    ]);

    return {
      staffCount: staff.length,
      managerCount: managers.length,
    };
  }

  async productCount(): Promise<{ productCount: number }> {
    const storeIds = this.storeFilterIds();
    const rows = await this.prisma.tenant.inventoryItem.findMany({
      where: { storeId: { in: storeIds } },
      distinct: ["productId"],
      select: { productId: true },
    });
    return { productCount: rows.length };
  }

  async topProductsByUnits(fromStr?: string, toStr?: string) {
    const { from, to } = this.resolveSalePeriod(fromStr, toStr);
    const storeIds = this.storeFilterIds();

    const grouped = await this.prisma.tenant.saleLine.groupBy({
      by: ["productId"],
      where: {
        sale: {
          storeId: { in: storeIds },
          soldAt: { gte: from, lte: to },
        },
      },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    });

    const productIds = grouped.map((g) => g.productId);
    const products =
      productIds.length === 0
        ? []
        : await this.prisma.tenant.product.findMany({
            where: { id: { in: productIds } },
            select: { id: true, name: true, sku: true },
          });
    const byId = new Map(products.map((p) => [p.id, p]));

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      items: grouped.map((g) => {
        const p = byId.get(g.productId);
        const units = g._sum.quantity ?? 0;
        return {
          productId: g.productId,
          name: p?.name ?? "—",
          sku: p?.sku ?? "—",
          unitsSold: units,
        };
      }),
    };
  }

  async topProductsByMargin(fromStr?: string, toStr?: string) {
    const businessId = this.tenantId();
    const { from, to } = this.resolveSalePeriod(fromStr, toStr);
    const storeIds = this.storeFilterIds();
    const storeSql = Prisma.join(
      storeIds.map((id) => Prisma.sql`${id}::uuid`),
    );

    const rows = await this.prisma.raw.$queryRaw<
      { product_id: string; margin: unknown; revenue: unknown }[]
    >(
      Prisma.sql`
        SELECT sl.product_id::text AS product_id,
               SUM((sl.unit_sale_price - COALESCE(sl.unit_cost_at_sale, 0)) * sl.quantity) AS margin,
               SUM(sl.unit_sale_price * sl.quantity) AS revenue
        FROM sale_lines sl
        INNER JOIN sales s ON s.id = sl.sale_id
        WHERE s.business_id = ${businessId}::uuid
          AND s.store_id IN (${storeSql})
          AND s.sold_at >= ${from}
          AND s.sold_at <= ${to}
        GROUP BY sl.product_id
        ORDER BY margin DESC NULLS LAST
        LIMIT 5
      `,
    );

    const productIds = rows.map((r) => r.product_id);
    const products =
      productIds.length === 0
        ? []
        : await this.prisma.tenant.product.findMany({
            where: { id: { in: productIds } },
            select: { id: true, name: true, sku: true },
          });
    const byId = new Map(products.map((p) => [p.id, p]));

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      items: rows.map((r) => {
        const p = byId.get(r.product_id);
        return {
          productId: r.product_id,
          name: p?.name ?? "—",
          sku: p?.sku ?? "—",
          margin: decToNumber(r.margin),
          revenue: decToNumber(r.revenue),
        };
      }),
    };
  }

  async salesTimeseries(fromStr?: string, toStr?: string) {
    const businessId = this.tenantId();
    const { from, to } = this.resolveSalePeriod(fromStr, toStr);
    const storeIds = this.storeFilterIds();
    const storeSql = Prisma.join(
      storeIds.map((id) => Prisma.sql`${id}::uuid`),
    );

    const rows = await this.prisma.raw.$queryRaw<
      { day: Date; revenue: unknown; sale_count: bigint }[]
    >(
      Prisma.sql`
        SELECT (s.sold_at AT TIME ZONE 'UTC')::date AS day,
               SUM(sl.quantity * sl.unit_sale_price) AS revenue,
               COUNT(DISTINCT s.id) AS sale_count
        FROM sales s
        INNER JOIN sale_lines sl ON sl.sale_id = s.id
        WHERE s.business_id = ${businessId}::uuid
          AND s.store_id IN (${storeSql})
          AND s.sold_at >= ${from}
          AND s.sold_at <= ${to}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
    );

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      points: rows.map((r) => ({
        date: r.day.toISOString().slice(0, 10),
        revenue: decToNumber(r.revenue),
        saleCount: Number(r.sale_count),
      })),
    };
  }

  async revenueByStore(fromStr?: string, toStr?: string) {
    const businessId = this.tenantId();
    const { from, to } = this.resolveSalePeriod(fromStr, toStr);
    const storeIds = this.storeFilterIds();
    const storeSql = Prisma.join(
      storeIds.map((id) => Prisma.sql`${id}::uuid`),
    );

    const rows = await this.prisma.raw.$queryRaw<
      { store_id: string; name: string; revenue: unknown }[]
    >(
      Prisma.sql`
        SELECT s.store_id::text AS store_id,
               st.name AS name,
               SUM(sl.quantity * sl.unit_sale_price) AS revenue
        FROM sales s
        INNER JOIN sale_lines sl ON sl.sale_id = s.id
        INNER JOIN stores st ON st.id = s.store_id
        WHERE s.business_id = ${businessId}::uuid
          AND s.store_id IN (${storeSql})
          AND s.sold_at >= ${from}
          AND s.sold_at <= ${to}
        GROUP BY s.store_id, st.name
        ORDER BY revenue DESC
      `,
    );

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      items: rows.map((r) => ({
        storeId: r.store_id,
        name: r.name,
        revenue: decToNumber(r.revenue),
      })),
    };
  }

  async sellersRanking(fromStr?: string, toStr?: string) {
    const businessId = this.tenantId();
    const { from, to } = this.resolveSalePeriod(fromStr, toStr);
    const storeIds = this.storeFilterIds();
    const storeSql = Prisma.join(
      storeIds.map((id) => Prisma.sql`${id}::uuid`),
    );

    const rows = await this.prisma.raw.$queryRaw<
      {
        user_id: string;
        sale_count: bigint;
        revenue: unknown;
      }[]
    >(
      Prisma.sql`
        SELECT s.sold_by_user_id::text AS user_id,
               COUNT(DISTINCT s.id) AS sale_count,
               SUM(sl.quantity * sl.unit_sale_price) AS revenue
        FROM sales s
        INNER JOIN sale_lines sl ON sl.sale_id = s.id
        WHERE s.business_id = ${businessId}::uuid
          AND s.store_id IN (${storeSql})
          AND s.sold_at >= ${from}
          AND s.sold_at <= ${to}
          AND s.sold_by_user_id IS NOT NULL
        GROUP BY s.sold_by_user_id
        ORDER BY revenue DESC NULLS LAST
      `,
    );

    const userIds = rows.map((r) => r.user_id);
    const users =
      userIds.length === 0
        ? []
        : await this.prisma.raw.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, displayName: true, email: true },
          });
    const byId = new Map(users.map((u) => [u.id, u]));

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      sellers: rows.map((r, index) => {
        const u = byId.get(r.user_id);
        return {
          rank: index + 1,
          userId: r.user_id,
          displayName: u?.displayName ?? u?.email ?? r.user_id,
          email: u?.email ?? null,
          saleCount: Number(r.sale_count),
          revenue: decToNumber(r.revenue),
        };
      }),
    };
  }
}
