import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import {
  PrismaService,
  STORE_FILTER_IDS_CLS_KEY,
  TENANT_CLS_KEY,
} from "../../database/prisma.service";

@Injectable()
export class InventoryService {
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

  async list() {
    const storeIds = this.storeFilterIds();
    return this.prisma.tenant.inventoryItem.findMany({
      where: { storeId: { in: storeIds } },
      include: { store: true, product: true },
    });
  }

  async createItem(dto: {
    storeId: string;
    productId: string;
    quantityOnHand?: number;
    reorderPoint?: number;
  }) {
    const businessId = this.tenantId();
    await this.assertStoreInTenant(dto.storeId, businessId);
    this.assertStoreInFilter(dto.storeId);
    await this.assertProductInTenant(dto.productId, businessId);
    return this.prisma.tenant.inventoryItem.create({
      data: {
        storeId: dto.storeId,
        productId: dto.productId,
        quantityOnHand: dto.quantityOnHand ?? 0,
        reorderPoint: dto.reorderPoint,
      },
    });
  }

  async createMovement(dto: {
    storeId: string;
    productId: string;
    delta: number;
    reason: "ADJUSTMENT" | "SALE" | "RESTOCK" | "TRANSFER";
    note?: string;
  }) {
    const businessId = this.tenantId();
    await this.assertStoreInTenant(dto.storeId, businessId);
    this.assertStoreInFilter(dto.storeId);
    await this.assertProductInTenant(dto.productId, businessId);
    const item = await this.prisma.tenant.inventoryItem.findFirst({
      where: { storeId: dto.storeId, productId: dto.productId },
    });
    if (!item) {
      throw new NotFoundException("Inventory item not found for store/product");
    }
    const nextQty = item.quantityOnHand + dto.delta;
    if (nextQty < 0) {
      throw new BadRequestException("Insufficient stock for movement");
    }
    return this.prisma.raw.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(
        `SELECT set_config('app.tenant_id', $1, true)`,
        businessId,
      );
      const mov = await tx.inventoryMovement.create({
        data: {
          storeId: dto.storeId,
          productId: dto.productId,
          delta: dto.delta,
          reason: dto.reason,
          note: dto.note,
        },
      });
      await tx.inventoryItem.update({
        where: { id: item.id },
        data: { quantityOnHand: nextQty },
      });
      return mov;
    });
  }

  private assertStoreInFilter(storeId: string) {
    const allowed = this.storeFilterIds();
    if (!allowed.includes(storeId)) {
      throw new BadRequestException("Store not in current scope");
    }
  }

  private async assertStoreInTenant(storeId: string, businessId: string) {
    const store = await this.prisma.raw.store.findFirst({
      where: { id: storeId, businessId },
    });
    if (!store) {
      throw new NotFoundException("Store not found in tenant");
    }
  }

  private async assertProductInTenant(productId: string, businessId: string) {
    const product = await this.prisma.raw.product.findFirst({
      where: { id: productId, businessId },
    });
    if (!product) {
      throw new NotFoundException("Product not found in tenant");
    }
  }
}
