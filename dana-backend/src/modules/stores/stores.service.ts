import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ClsService } from "nestjs-cls";
import type { RequestUser } from "../../common/interfaces/request-user";
import { StoreAccessService } from "../../common/services/store-access.service";
import { PrismaService, TENANT_CLS_KEY } from "../../database/prisma.service";
import type { CreateStoreDto, UpdateStoreDto } from "./stores.dto";

type StoreRow = {
  id: string;
  businessId: string;
  name: string;
  addressLine1: string | null;
  city: string | null;
  countryCode: string | null;
  latitude: Prisma.Decimal | null;
  longitude: Prisma.Decimal | null;
  createdAt: Date;
  updatedAt: Date;
};

function serializeStore(row: StoreRow) {
  return {
    id: row.id,
    businessId: row.businessId,
    name: row.name,
    addressLine1: row.addressLine1,
    city: row.city,
    countryCode: row.countryCode,
    latitude:
      row.latitude === null ? null : Number(row.latitude.toString()),
    longitude:
      row.longitude === null ? null : Number(row.longitude.toString()),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class StoresService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(StoreAccessService) private readonly storeAccess: StoreAccessService,
  ) {}

  private tenantId(): string {
    const id = this.cls.get<string | undefined>(TENANT_CLS_KEY);
    if (!id) {
      throw new Error("Tenant context missing");
    }
    return id;
  }

  private async assertCanManageStores(user: RequestUser): Promise<void> {
    if (user.isSystemAdmin) {
      return;
    }
    const businessId = this.tenantId();
    const m = await this.prisma.raw.businessMembership.findFirst({
      where: {
        userId: user.userId,
        businessId,
        status: "ACTIVE",
        role: "OWNER",
      },
    });
    if (!m) {
      throw new ForbiddenException("Not allowed to manage stores");
    }
  }

  private async accessibleIds(user: RequestUser): Promise<string[]> {
    const businessId = this.tenantId();
    const { ids } = await this.storeAccess.getAccessibleStores(
      user.userId,
      businessId,
      user.isSystemAdmin,
    );
    return ids;
  }

  async listPaginated(user: RequestUser, page: number, pageSize: number) {
    const ids = await this.accessibleIds(user);
    const safePage = Math.max(1, page);
    const safeSize = Math.min(50, Math.max(1, pageSize));
    const total = ids.length;
    if (total === 0) {
      return {
        items: [] as ReturnType<typeof serializeStore>[],
        total: 0,
        page: safePage,
        pageSize: safeSize,
      };
    }
    const skip = (safePage - 1) * safeSize;
    const rows = await this.prisma.tenant.store.findMany({
      where: { id: { in: ids } },
      orderBy: { name: "asc" },
      skip,
      take: safeSize,
    });
    return {
      items: rows.map((r) => serializeStore(r as StoreRow)),
      total,
      page: safePage,
      pageSize: safeSize,
    };
  }

  async findById(user: RequestUser, id: string) {
    const ids = await this.accessibleIds(user);
    if (!ids.includes(id)) {
      throw new NotFoundException("Store not found");
    }
    const row = await this.prisma.tenant.store.findFirst({
      where: { id },
    });
    if (!row) {
      throw new NotFoundException("Store not found");
    }
    return serializeStore(row as StoreRow);
  }

  async create(user: RequestUser, dto: CreateStoreDto) {
    await this.assertCanManageStores(user);
    const businessId = this.tenantId();
    const row = await this.prisma.tenant.store.create({
      data: {
        businessId,
        name: dto.name,
        addressLine1: dto.addressLine1,
        city: dto.city,
        countryCode: dto.countryCode,
        ...(dto.latitude !== undefined && {
          latitude: new Prisma.Decimal(dto.latitude),
        }),
        ...(dto.longitude !== undefined && {
          longitude: new Prisma.Decimal(dto.longitude),
        }),
      } satisfies Prisma.StoreUncheckedCreateInput,
    });
    return serializeStore(row as StoreRow);
  }

  async update(user: RequestUser, id: string, dto: UpdateStoreDto) {
    await this.assertCanManageStores(user);
    const ids = await this.accessibleIds(user);
    if (!ids.includes(id)) {
      throw new NotFoundException("Store not found");
    }
    const touched =
      dto.name !== undefined ||
      dto.addressLine1 !== undefined ||
      dto.city !== undefined ||
      dto.countryCode !== undefined ||
      dto.latitude !== undefined ||
      dto.longitude !== undefined;
    if (!touched) {
      throw new BadRequestException("No fields to update");
    }
    const data: Prisma.StoreUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.addressLine1 !== undefined) data.addressLine1 = dto.addressLine1;
    if (dto.city !== undefined) data.city = dto.city;
    if (dto.countryCode !== undefined) data.countryCode = dto.countryCode;
    if (dto.latitude !== undefined) {
      data.latitude = new Prisma.Decimal(dto.latitude);
    }
    if (dto.longitude !== undefined) {
      data.longitude = new Prisma.Decimal(dto.longitude);
    }
    const row = await this.prisma.tenant.store.update({
      where: { id },
      data,
    });
    return serializeStore(row as StoreRow);
  }

  /**
   * Hard delete; related rows cascade per Prisma schema (inventory, sales, accesses, etc.).
   */
  async remove(user: RequestUser, id: string) {
    await this.assertCanManageStores(user);
    const ids = await this.accessibleIds(user);
    if (!ids.includes(id)) {
      throw new NotFoundException("Store not found");
    }
    await this.prisma.tenant.store.delete({ where: { id } });
  }
}
