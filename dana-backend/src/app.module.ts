import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ClsModule } from "nestjs-cls";
import { CommonModule } from "./common/common.module";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { StoreContextGuard } from "./common/guards/store-context.guard";
import { TenantSlugGuard } from "./common/guards/tenant-slug.guard";
import { PrismaModule } from "./database/prisma.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { AuthModule } from "./modules/auth/auth.module";
import { BusinessesModule } from "./modules/businesses/businesses.module";
import { HealthModule } from "./modules/health/health.module";
import { InventoryModule } from "./modules/inventory/inventory.module";
import { ProductsModule } from "./modules/products/products.module";
import { PublicModule } from "./modules/public/public.module";
import { StoresModule } from "./modules/stores/stores.module";
import { UsersModule } from "./modules/users/users.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
    }),
    CommonModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    BusinessesModule,
    StoresModule,
    ProductsModule,
    InventoryModule,
    AnalyticsModule,
    DashboardModule,
    HealthModule,
    PublicModule,
  ],
  providers: [
    JwtAuthGuard,
    TenantSlugGuard,
    StoreContextGuard,
    {
      provide: APP_GUARD,
      useExisting: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: TenantSlugGuard,
    },
  ],
})
export class AppModule {}
