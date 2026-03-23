import { Inject, Injectable } from "@nestjs/common";
import type { BusinessMembershipRole } from "@prisma/client";
import { PrismaService } from "../../database/prisma.service";

export type AccessibleStoresResult = {
  ids: string[];
  canSelectAllStores: boolean;
  role: BusinessMembershipRole | null;
};

@Injectable()
export class StoreAccessService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  /**
   * OWNER + system admin: all stores in the business.
   * MANAGER/STAFF: only `StoreUserAccess` rows for that business (empty = none).
   */
  async getAccessibleStores(
    userId: string,
    businessId: string,
    isSystemAdmin: boolean,
  ): Promise<AccessibleStoresResult> {
    if (isSystemAdmin) {
      const stores = await this.prisma.raw.store.findMany({
        where: { businessId },
        select: { id: true },
        orderBy: { name: "asc" },
      });
      return {
        ids: stores.map((s) => s.id),
        canSelectAllStores: true,
        role: null,
      };
    }

    const membership = await this.prisma.raw.businessMembership.findFirst({
      where: { userId, businessId, status: "ACTIVE" },
    });
    if (!membership) {
      return { ids: [], canSelectAllStores: false, role: null };
    }

    if (membership.role === "OWNER") {
      const stores = await this.prisma.raw.store.findMany({
        where: { businessId },
        select: { id: true },
        orderBy: { name: "asc" },
      });
      return {
        ids: stores.map((s) => s.id),
        canSelectAllStores: true,
        role: membership.role,
      };
    }

    const accessRows = await this.prisma.raw.storeUserAccess.findMany({
      where: { userId, store: { businessId } },
      select: { storeId: true },
    });
    const rawIds = [...new Set(accessRows.map((r) => r.storeId))];
    if (rawIds.length === 0) {
      return {
        ids: [],
        canSelectAllStores: false,
        role: membership.role,
      };
    }

    const stores = await this.prisma.raw.store.findMany({
      where: { id: { in: rawIds }, businessId },
      orderBy: { name: "asc" },
      select: { id: true },
    });

    return {
      ids: stores.map((s) => s.id),
      canSelectAllStores: stores.length > 1,
      role: membership.role,
    };
  }
}
