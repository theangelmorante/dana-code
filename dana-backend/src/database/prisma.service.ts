import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { ClsService } from "nestjs-cls";
import { createTenantExtension } from "./prisma-tenant.extension";

export const TENANT_CLS_KEY = "tenantId";
/** When true, client sent `x-store-scope: all` and may see multiple stores. */
export const STORE_SCOPE_ALL_CLS_KEY = "storeScopeAll";
/** Store IDs allowed for the current request (inventory / analytics). */
export const STORE_FILTER_IDS_CLS_KEY = "storeFilterIds";

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  /** Raw client (admin/system, migrations, business bootstrap). */
  readonly raw: PrismaClient;
  /** Tenant-scoped client when CLS `tenantId` is set (from TenantGuard). */
  readonly tenant: PrismaClient;

  constructor(@Inject(ClsService) private readonly cls: ClsService) {
    this.raw = new PrismaClient();
    this.tenant = this.raw.$extends(
      createTenantExtension(this.cls),
    ) as unknown as PrismaClient;
  }

  async onModuleInit(): Promise<void> {
    await this.raw.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.raw.$disconnect();
  }

  /**
   * Run work inside a transaction with RLS session variable set (defense in depth).
   */
  async withTenantRls<T>(
    tenantId: string,
    fn: (tx: PrismaClient) => Promise<T>,
  ): Promise<T> {
    return this.raw.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(
        `SELECT set_config('app.tenant_id', $1, true)`,
        tenantId,
      );
      return fn(tx as PrismaClient);
    });
  }
}
