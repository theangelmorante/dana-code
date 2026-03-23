import { Controller, Get, Inject, Query, UseGuards } from "@nestjs/common";
import { StoreContextGuard } from "../../common/guards/store-context.guard";
import { TenantGuard } from "../../common/guards/tenant.guard";
import { DashboardService } from "./dashboard.service";

@Controller("dashboard")
@UseGuards(TenantGuard, StoreContextGuard)
export class DashboardController {
  constructor(
    @Inject(DashboardService) private readonly dashboard: DashboardService,
  ) {}

  @Get("kpis/team")
  teamKpis() {
    return this.dashboard.teamKpis();
  }

  @Get("kpis/product-count")
  productCount() {
    return this.dashboard.productCount();
  }

  @Get("charts/top-products-by-units")
  topProductsByUnits(
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.dashboard.topProductsByUnits(from, to);
  }

  @Get("charts/top-products-by-margin")
  topProductsByMargin(
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.dashboard.topProductsByMargin(from, to);
  }

  @Get("charts/sales-timeseries")
  salesTimeseries(
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.dashboard.salesTimeseries(from, to);
  }

  @Get("charts/revenue-by-store")
  revenueByStore(
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.dashboard.revenueByStore(from, to);
  }

  @Get("sellers/ranking")
  sellersRanking(
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.dashboard.sellersRanking(from, to);
  }
}
