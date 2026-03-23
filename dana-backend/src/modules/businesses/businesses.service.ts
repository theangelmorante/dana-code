import { Inject, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { normalizeTenantSlug } from "../../common/utils/tenant-slug.util";
import { PrismaService, TENANT_CLS_KEY } from "../../database/prisma.service";

function slugifyFromName(name: string): string {
  const s = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s.length > 0 ? s : "business";
}

@Injectable()
export class BusinessesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ClsService) private readonly cls: ClsService,
  ) {}

  async listForUser(userId: string) {
    const rows = await this.prisma.raw.businessMembership.findMany({
      where: { userId, status: "ACTIVE" },
      include: { business: true },
    });
    return rows.map((m) => ({
      businessId: m.businessId,
      role: m.role,
      name: m.business.name,
      slug: m.business.slug,
    }));
  }

  async createForUser(
    userId: string,
    dto: { name: string; slug?: string },
  ) {
    const base = dto.slug
      ? normalizeTenantSlug(dto.slug)
      : slugifyFromName(dto.name);
    let slug = base;
    let n = 0;
    while (
      await this.prisma.raw.business.findFirst({ where: { slug } })
    ) {
      n += 1;
      slug = `${base}-${n}`;
    }
    const business = await this.prisma.raw.business.create({
      data: {
        name: dto.name,
        slug,
        memberships: {
          create: {
            userId,
            role: "OWNER",
            status: "ACTIVE",
          },
        },
      },
    });
    return { businessId: business.id, name: business.name, slug: business.slug };
  }

  async getCurrentTenantSummary() {
    const tenantId = this.cls.get<string | undefined>(TENANT_CLS_KEY);
    if (!tenantId) {
      return null;
    }
    return this.prisma.tenant.business.findFirst({
      where: { id: tenantId },
      include: {
        _count: { select: { stores: true, products: true } },
      },
    });
  }
}
