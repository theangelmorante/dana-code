import {
  Controller,
  ForbiddenException,
  Get,
  Inject,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from "@nestjs/common";
import { suggestReorder } from "dana-analytics";
import { ClsService } from "nestjs-cls";
import { StoreContextGuard } from "../../common/guards/store-context.guard";
import { TenantGuard } from "../../common/guards/tenant.guard";
import {
  STORE_FILTER_IDS_CLS_KEY,
  TENANT_CLS_KEY,
} from "../../database/prisma.service";

@Controller("analytics")
@UseGuards(TenantGuard, StoreContextGuard)
export class AnalyticsController {
  constructor(@Inject(ClsService) private readonly cls: ClsService) {}

  @Get("reorder-suggestion")
  async reorderSuggestion(
    @Query("storeId", ParseUUIDPipe) storeId: string,
    @Query("productId", ParseUUIDPipe) productId: string,
  ) {
    const allowed = this.cls.get<string[] | undefined>(STORE_FILTER_IDS_CLS_KEY);
    if (!allowed?.includes(storeId)) {
      throw new ForbiddenException("Store not in current scope");
    }
    const businessId = this.cls.get<string>(TENANT_CLS_KEY);
    return suggestReorder({
      businessId,
      storeId,
      productId,
    });
  }
}
