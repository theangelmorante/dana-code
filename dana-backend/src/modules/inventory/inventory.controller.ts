import { Body, Controller, Get, Inject, Post, UseGuards } from "@nestjs/common";
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { StoreContextGuard } from "../../common/guards/store-context.guard";
import { TenantGuard } from "../../common/guards/tenant.guard";
import { InventoryService } from "./inventory.service";

class CreateInventoryItemDto {
  @IsUUID()
  storeId!: string;

  @IsUUID()
  productId!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  quantityOnHand?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  reorderPoint?: number;
}

class CreateMovementDto {
  @IsUUID()
  storeId!: string;

  @IsUUID()
  productId!: string;

  @Type(() => Number)
  @IsInt()
  delta!: number;

  @IsString()
  reason!: "ADJUSTMENT" | "SALE" | "RESTOCK" | "TRANSFER";

  @IsOptional()
  @IsString()
  note?: string;
}

@Controller("inventory")
@UseGuards(TenantGuard, StoreContextGuard)
export class InventoryController {
  constructor(
    @Inject(InventoryService) private readonly inventory: InventoryService,
  ) {}

  @Get()
  list() {
    return this.inventory.list();
  }

  @Post("items")
  createItem(@Body() body: CreateInventoryItemDto) {
    return this.inventory.createItem(body);
  }

  @Post("movements")
  createMovement(@Body() body: CreateMovementDto) {
    return this.inventory.createMovement(body);
  }
}
