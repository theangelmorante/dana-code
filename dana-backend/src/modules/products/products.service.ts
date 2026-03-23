import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { Prisma } from "@prisma/client";
import type { RequestUser } from "../../common/interfaces/request-user";
import {
  PrismaService,
  STORE_FILTER_IDS_CLS_KEY,
  TENANT_CLS_KEY,
} from "../../database/prisma.service";
import type {
  AddProductImageDto,
  CreateProductDto,
  ProductAnalyticsQueryDto,
  UpdateProductDto,
} from "./products.dto";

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

type ProductRow = {
  id: string;
  businessId: string;
  sku: string;
  name: string;
  description: string | null;
  attributes: Prisma.JsonValue | null;
  purchasePrice: Prisma.Decimal | null;
  salePrice: Prisma.Decimal;
  measureUnitId: string;
  createdAt: Date;
  updatedAt: Date;
};

function serializeProductCore(row: ProductRow) {
  return {
    id: row.id,
    businessId: row.businessId,
    sku: row.sku,
    name: row.name,
    description: row.description,
    attributes: row.attributes,
    purchasePrice:
      row.purchasePrice === null ? null : Number(row.purchasePrice.toString()),
    salePrice: Number(row.salePrice.toString()),
    measureUnitId: row.measureUnitId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ClsService) private readonly cls: ClsService,
  ) {}

  private tenantId(): string {
    const id = this.cls.get<string | undefined>(TENANT_CLS_KEY);
    if (!id) {
      throw new Error("Tenant context missing");
    }
    return id;
  }

  private storeFilterIds(): string[] {
    const ids = this.cls.get<string[] | undefined>(STORE_FILTER_IDS_CLS_KEY);
    if (!ids?.length) {
      throw new Error("Store filter context missing");
    }
    return ids;
  }

  private resolveSalePeriod(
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

  async assertCanMutateProducts(user: RequestUser): Promise<void> {
    if (user.isSystemAdmin) {
      return;
    }
    const businessId = this.tenantId();
    const m = await this.prisma.raw.businessMembership.findFirst({
      where: {
        userId: user.userId,
        businessId,
        status: "ACTIVE",
        role: { in: ["OWNER", "MANAGER"] },
      },
    });
    if (!m) {
      throw new ForbiddenException("Not allowed to manage products");
    }
  }

  private async assertProductInStoreScope(productId: string): Promise<void> {
    const storeIds = this.storeFilterIds();
    const n = await this.prisma.tenant.inventoryItem.count({
      where: { productId, storeId: { in: storeIds } },
    });
    if (n === 0) {
      throw new NotFoundException("Product not found in current store scope");
    }
  }

  async listScopedPaginated(page: number, pageSize: number) {
    const storeIds = this.storeFilterIds();
    const safePage = Math.max(1, page);
    const safeSize = Math.min(50, Math.max(1, pageSize));

    const grouped = await this.prisma.tenant.inventoryItem.groupBy({
      by: ["productId"],
      where: { storeId: { in: storeIds } },
      _sum: { quantityOnHand: true },
    });

    if (grouped.length === 0) {
      return {
        items: [] as Record<string, unknown>[],
        total: 0,
        page: safePage,
        pageSize: safeSize,
      };
    }

    const qtyByProduct = new Map(
      grouped.map((g) => [g.productId, g._sum.quantityOnHand ?? 0]),
    );
    const productIds = [...qtyByProduct.keys()];

    const orderedIds = await this.prisma.tenant.product.findMany({
      where: { id: { in: productIds } },
      orderBy: { name: "asc" },
      select: { id: true },
    });

    const total = orderedIds.length;
    const skip = (safePage - 1) * safeSize;
    const pageIds = orderedIds.slice(skip, skip + safeSize).map((p) => p.id);

    if (pageIds.length === 0) {
      return {
        items: [],
        total,
        page: safePage,
        pageSize: safeSize,
      };
    }

    const products = await this.prisma.tenant.product.findMany({
      where: { id: { in: pageIds } },
      include: {
        measureUnit: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
      },
    });

    const orderIndex = new Map(pageIds.map((id, i) => [id, i]));
    products.sort(
      (a, b) => (orderIndex.get(a.id) ?? 0) - (orderIndex.get(b.id) ?? 0),
    );

    return {
      items: products.map((p) => {
        const primary = p.images[0];
        return {
          ...serializeProductCore(p as ProductRow),
          quantityOnHand: qtyByProduct.get(p.id) ?? 0,
          measureUnit: {
            id: p.measureUnit.id,
            code: p.measureUnit.code,
            label: p.measureUnit.label,
            symbol: p.measureUnit.symbol,
          },
          primaryImageUrl: primary?.url ?? null,
        };
      }),
      total,
      page: safePage,
      pageSize: safeSize,
    };
  }

  async findOneScoped(productId: string) {
    await this.assertProductInStoreScope(productId);
    const p = await this.prisma.tenant.product.findFirst({
      where: { id: productId },
      include: {
        measureUnit: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });
    if (!p) {
      throw new NotFoundException("Product not found");
    }
    return {
      ...serializeProductCore(p as ProductRow),
      measureUnit: {
        id: p.measureUnit.id,
        code: p.measureUnit.code,
        label: p.measureUnit.label,
        symbol: p.measureUnit.symbol,
      },
      images: p.images.map((im) => ({
        id: im.id,
        url: im.url,
        sortOrder: im.sortOrder,
        createdAt: im.createdAt.toISOString(),
      })),
    };
  }

  async create(user: RequestUser, dto: CreateProductDto) {
    await this.assertCanMutateProducts(user);
    const businessId = this.tenantId();
    const code = dto.measureUnitCode ?? "UNIT";
    const mu = await this.prisma.raw.measureUnit.findUnique({
      where: { code },
    });
    if (!mu) {
      throw new BadRequestException(`Unknown measure unit code: ${code}`);
    }
    const row = await this.prisma.tenant.product.create({
      data: {
        businessId,
        sku: dto.sku,
        name: dto.name,
        description: dto.description,
        measureUnitId: mu.id,
        salePrice: new Prisma.Decimal(dto.salePrice),
        purchasePrice:
          dto.purchasePrice !== undefined
            ? new Prisma.Decimal(dto.purchasePrice)
            : undefined,
        attributes: (dto.attributes ?? undefined) as
          | Prisma.InputJsonValue
          | undefined,
      },
      include: { measureUnit: true, images: true },
    });
    return {
      ...serializeProductCore(row as ProductRow),
      measureUnit: {
        id: row.measureUnit.id,
        code: row.measureUnit.code,
        label: row.measureUnit.label,
        symbol: row.measureUnit.symbol,
      },
      images: row.images.map((im) => ({
        id: im.id,
        url: im.url,
        sortOrder: im.sortOrder,
        createdAt: im.createdAt.toISOString(),
      })),
    };
  }

  async update(user: RequestUser, productId: string, dto: UpdateProductDto) {
    await this.assertCanMutateProducts(user);
    const existing = await this.prisma.tenant.product.findFirst({
      where: { id: productId },
    });
    if (!existing) {
      throw new NotFoundException("Product not found");
    }
    const touched =
      dto.sku !== undefined ||
      dto.name !== undefined ||
      dto.description !== undefined ||
      dto.salePrice !== undefined ||
      dto.purchasePrice !== undefined ||
      dto.measureUnitCode !== undefined ||
      dto.attributes !== undefined;
    if (!touched) {
      throw new BadRequestException("No fields to update");
    }
    let measureUnitId = existing.measureUnitId;
    if (dto.measureUnitCode !== undefined) {
      const mu = await this.prisma.raw.measureUnit.findUnique({
        where: { code: dto.measureUnitCode },
      });
      if (!mu) {
        throw new BadRequestException(
          `Unknown measure unit code: ${dto.measureUnitCode}`,
        );
      }
      measureUnitId = mu.id;
    }
    const data: Prisma.ProductUpdateInput = {};
    if (dto.sku !== undefined) data.sku = dto.sku;
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.salePrice !== undefined) {
      data.salePrice = new Prisma.Decimal(dto.salePrice);
    }
    if (dto.purchasePrice !== undefined) {
      data.purchasePrice = new Prisma.Decimal(dto.purchasePrice);
    }
    if (dto.attributes !== undefined) {
      data.attributes = dto.attributes as Prisma.InputJsonValue;
    }
    if (dto.measureUnitCode !== undefined) {
      data.measureUnit = { connect: { id: measureUnitId } };
    }
    const row = await this.prisma.tenant.product.update({
      where: { id: productId },
      data,
      include: { measureUnit: true, images: { orderBy: { sortOrder: "asc" } } },
    });
    return {
      ...serializeProductCore(row as ProductRow),
      measureUnit: {
        id: row.measureUnit.id,
        code: row.measureUnit.code,
        label: row.measureUnit.label,
        symbol: row.measureUnit.symbol,
      },
      images: row.images.map((im) => ({
        id: im.id,
        url: im.url,
        sortOrder: im.sortOrder,
        createdAt: im.createdAt.toISOString(),
      })),
    };
  }

  async remove(user: RequestUser, productId: string) {
    await this.assertCanMutateProducts(user);
    const existing = await this.prisma.tenant.product.findFirst({
      where: { id: productId },
    });
    if (!existing) {
      throw new NotFoundException("Product not found");
    }
    const lines = await this.prisma.tenant.saleLine.count({
      where: { productId },
    });
    if (lines > 0) {
      throw new ConflictException(
        "Cannot delete product with sales history; remove or archive differently.",
      );
    }
    await this.prisma.tenant.product.delete({ where: { id: productId } });
  }

  async addImage(
    user: RequestUser,
    productId: string,
    dto: AddProductImageDto,
  ) {
    await this.assertCanMutateProducts(user);
    const existing = await this.prisma.tenant.product.findFirst({
      where: { id: productId },
    });
    if (!existing) {
      throw new NotFoundException("Product not found");
    }
    const row = await this.prisma.tenant.productImage.create({
      data: {
        productId,
        url: dto.url,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
    return {
      id: row.id,
      productId: row.productId,
      url: row.url,
      sortOrder: row.sortOrder,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async removeImage(
    user: RequestUser,
    productId: string,
    imageId: string,
  ): Promise<void> {
    await this.assertCanMutateProducts(user);
    const existing = await this.prisma.tenant.product.findFirst({
      where: { id: productId },
    });
    if (!existing) {
      throw new NotFoundException("Product not found");
    }
    const img = await this.prisma.tenant.productImage.findFirst({
      where: { id: imageId, productId },
    });
    if (!img) {
      throw new NotFoundException("Image not found");
    }
    await this.prisma.tenant.productImage.delete({ where: { id: imageId } });
  }

  async productAnalytics(productId: string, query: ProductAnalyticsQueryDto) {
    await this.assertProductInStoreScope(productId);
    const businessId = this.tenantId();
    const storeIds = this.storeFilterIds();
    const { from, to } = this.resolveSalePeriod(query.from, query.to);
    const recentLimit = query.recentLimit ?? 25;
    const storeSql = Prisma.join(
      storeIds.map((id) => Prisma.sql`${id}::uuid`),
    );

    const recentRows = await this.prisma.raw.$queryRaw<
      {
        line_id: string;
        sale_id: string;
        sold_at: Date;
        store_name: string;
        quantity: number;
        line_revenue: unknown;
      }[]
    >(
      Prisma.sql`
        SELECT sl.id::text AS line_id,
               s.id::text AS sale_id,
               s.sold_at,
               st.name AS store_name,
               sl.quantity,
               (sl.quantity * sl.unit_sale_price) AS line_revenue
        FROM sale_lines sl
        INNER JOIN sales s ON s.id = sl.sale_id
        INNER JOIN stores st ON st.id = s.store_id
        WHERE s.business_id = ${businessId}::uuid
          AND s.store_id IN (${storeSql})
          AND sl.product_id = ${productId}::uuid
          AND s.sold_at >= ${from}
          AND s.sold_at <= ${to}
        ORDER BY s.sold_at DESC
        LIMIT ${recentLimit}
      `,
    );

    const profitRows = await this.prisma.raw.$queryRaw<
      { profit: unknown; revenue: unknown }[]
    >(
      Prisma.sql`
        SELECT
          SUM((sl.unit_sale_price - COALESCE(sl.unit_cost_at_sale, 0)) * sl.quantity) AS profit,
          SUM(sl.quantity * sl.unit_sale_price) AS revenue
        FROM sale_lines sl
        INNER JOIN sales s ON s.id = sl.sale_id
        WHERE s.business_id = ${businessId}::uuid
          AND s.store_id IN (${storeSql})
          AND sl.product_id = ${productId}::uuid
          AND s.sold_at >= ${from}
          AND s.sold_at <= ${to}
      `,
    );

    const sellerRows = await this.prisma.raw.$queryRaw<
      {
        user_id: string;
        sale_count: bigint;
        revenue: unknown;
        margin: unknown;
      }[]
    >(
      Prisma.sql`
        SELECT s.sold_by_user_id::text AS user_id,
               COUNT(DISTINCT s.id) AS sale_count,
               SUM(sl.quantity * sl.unit_sale_price) AS revenue,
               SUM((sl.unit_sale_price - COALESCE(sl.unit_cost_at_sale, 0)) * sl.quantity) AS margin
        FROM sale_lines sl
        INNER JOIN sales s ON s.id = sl.sale_id
        WHERE s.business_id = ${businessId}::uuid
          AND s.store_id IN (${storeSql})
          AND sl.product_id = ${productId}::uuid
          AND s.sold_at >= ${from}
          AND s.sold_at <= ${to}
          AND s.sold_by_user_id IS NOT NULL
        GROUP BY s.sold_by_user_id
        ORDER BY revenue DESC NULLS LAST
        LIMIT 15
      `,
    );

    const userIds = sellerRows.map((r) => r.user_id);
    const users =
      userIds.length === 0
        ? []
        : await this.prisma.raw.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, displayName: true, email: true },
          });
    const byUser = new Map(users.map((u) => [u.id, u]));
    const pr = profitRows[0];

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      profitInPeriod: {
        profit: decToNumber(pr?.profit),
        revenue: decToNumber(pr?.revenue),
      },
      recentSales: recentRows.map((r) => ({
        lineId: r.line_id,
        saleId: r.sale_id,
        soldAt: r.sold_at.toISOString(),
        storeName: r.store_name,
        quantity: r.quantity,
        lineRevenue: decToNumber(r.line_revenue),
      })),
      sellers: sellerRows.map((r, index) => {
        const u = byUser.get(r.user_id);
        return {
          rank: index + 1,
          userId: r.user_id,
          displayName: u?.displayName ?? u?.email ?? r.user_id,
          email: u?.email ?? null,
          saleCount: Number(r.sale_count),
          revenue: decToNumber(r.revenue),
          margin: decToNumber(r.margin),
        };
      }),
    };
  }
}
