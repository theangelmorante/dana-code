import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import type { RequestUser } from "../../common/interfaces/request-user";
import { StoreContextGuard } from "../../common/guards/store-context.guard";
import { TenantGuard } from "../../common/guards/tenant.guard";
import {
  AddProductImageDto,
  CreateProductDto,
  ListProductsQueryDto,
  ProductAnalyticsQueryDto,
  UpdateProductDto,
} from "./products.dto";
import { ProductsService } from "./products.service";

@Controller("products")
@UseGuards(TenantGuard)
export class ProductsController {
  constructor(
    @Inject(ProductsService) private readonly products: ProductsService,
  ) {}

  @Get()
  @UseGuards(StoreContextGuard)
  listScoped(@Query() query: ListProductsQueryDto) {
    return this.products.listScopedPaginated(query.page, query.pageSize);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() body: CreateProductDto) {
    return this.products.create(user, body);
  }

  @Get(":id/analytics")
  @UseGuards(StoreContextGuard)
  analytics(
    @Param("id", ParseUUIDPipe) id: string,
    @Query() query: ProductAnalyticsQueryDto,
  ) {
    return this.products.productAnalytics(id, query);
  }

  @Post(":id/images")
  addImage(
    @CurrentUser() user: RequestUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: AddProductImageDto,
  ) {
    return this.products.addImage(user, id, body);
  }

  @Delete(":id/images/:imageId")
  removeImage(
    @CurrentUser() user: RequestUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Param("imageId", ParseUUIDPipe) imageId: string,
  ) {
    return this.products.removeImage(user, id, imageId);
  }

  @Get(":id")
  @UseGuards(StoreContextGuard)
  getOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.products.findOneScoped(id);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: RequestUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateProductDto,
  ) {
    return this.products.update(user, id, body);
  }

  @Delete(":id")
  remove(
    @CurrentUser() user: RequestUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.products.remove(user, id);
  }
}
