import { Body, Controller, Get, Inject, Post, UseGuards } from "@nestjs/common";
import { IsOptional, IsString, MinLength } from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { SkipTenantSlug } from "../../common/decorators/skip-tenant-slug.decorator";
import type { RequestUser } from "../../common/interfaces/request-user";
import { BusinessesService } from "./businesses.service";
import { TenantGuard } from "../../common/guards/tenant.guard";

class CreateBusinessDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsOptional()
  @IsString()
  slug?: string;
}

@Controller("businesses")
export class BusinessesController {
  constructor(
    @Inject(BusinessesService)
    private readonly businesses: BusinessesService,
  ) {}

  @Get()
  @SkipTenantSlug()
  listMine(@CurrentUser() user: RequestUser) {
    return this.businesses.listForUser(user.userId);
  }

  @Post()
  @SkipTenantSlug()
  create(
    @CurrentUser() user: RequestUser,
    @Body() body: CreateBusinessDto,
  ) {
    return this.businesses.createForUser(user.userId, body);
  }

  @Get("current")
  @UseGuards(TenantGuard)
  currentTenant() {
    return this.businesses.getCurrentTenantSummary();
  }
}
