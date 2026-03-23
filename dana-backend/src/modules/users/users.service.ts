import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { HEADER_TENANT_SLUG } from "@dana/shared";
import { normalizeTenantSlug } from "../../common/utils/tenant-slug.util";
import { StoreAccessService } from "../../common/services/store-access.service";
import { PrismaService } from "../../database/prisma.service";

@Injectable()
export class UsersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(StoreAccessService) private readonly storeAccess: StoreAccessService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.raw.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          include: { business: true },
        },
      },
    });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      isSystemAdmin: user.isSystemAdmin,
      businesses: user.memberships.map((m) => ({
        businessId: m.businessId,
        role: m.role,
        name: m.business.name,
        slug: m.business.slug,
      })),
    };
  }

  async getWorkspaceContext(
    userId: string,
    headers: Record<string, string | string[] | undefined>,
  ) {
    const user = await this.prisma.raw.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          include: { business: true },
        },
      },
    });
    if (!user) {
      throw new NotFoundException("User not found");
    }

    let businesses: { id: string; name: string; slug: string }[];
    if (user.isSystemAdmin) {
      businesses = await this.prisma.raw.business.findMany({
        select: { id: true, name: true, slug: true },
        orderBy: { name: "asc" },
      });
    } else {
      businesses = user.memberships.map((m) => ({
        id: m.businessId,
        name: m.business.name,
        slug: m.business.slug,
      }));
    }

    const rawSlug =
      headers[HEADER_TENANT_SLUG] ?? headers["x-tenant-slug"];
    const slugParam = Array.isArray(rawSlug) ? rawSlug[0] : rawSlug;
    let currentTenant: {
      businessId: string;
      name: string;
      slug: string;
      stores: { id: string; name: string }[];
      canSelectAllStores: boolean;
      membershipRole: "OWNER" | "MANAGER" | "STAFF" | null;
    } | null = null;

    if (slugParam?.trim()) {
      const normalized = normalizeTenantSlug(slugParam);
      const business = await this.prisma.raw.business.findFirst({
        where: { slug: normalized },
      });
      if (business) {
        let allowed = false;
        if (user.isSystemAdmin) {
          allowed = true;
        } else {
          const m = user.memberships.find(
            (x) => x.businessId === business.id,
          );
          allowed = !!m;
        }
        if (allowed) {
          const { ids, canSelectAllStores, role: membershipRole } =
            await this.storeAccess.getAccessibleStores(
              userId,
              business.id,
              user.isSystemAdmin,
            );
          const storeRows =
            ids.length === 0
              ? []
              : await this.prisma.raw.store.findMany({
                  where: { id: { in: ids }, businessId: business.id },
                  orderBy: { name: "asc" },
                  select: { id: true, name: true },
                });
          currentTenant = {
            businessId: business.id,
            name: business.name,
            slug: business.slug,
            stores: storeRows,
            canSelectAllStores,
            membershipRole,
          };
        }
      }
    }

    return {
      businesses,
      currentTenant,
      isSystemAdmin: user.isSystemAdmin,
    };
  }
}
