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
import { TenantGuard } from "../../common/guards/tenant.guard";
import {
  CreateStoreDto,
  ListStoresQueryDto,
  UpdateStoreDto,
} from "./stores.dto";
import { StoresService } from "./stores.service";

@Controller("stores")
@UseGuards(TenantGuard)
export class StoresController {
  constructor(
    @Inject(StoresService) private readonly stores: StoresService,
  ) {}

  @Get()
  list(
    @CurrentUser() user: RequestUser,
    @Query() query: ListStoresQueryDto,
  ) {
    return this.stores.listPaginated(user, query.page, query.pageSize);
  }

  @Get(":id")
  getOne(
    @CurrentUser() user: RequestUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.stores.findById(user, id);
  }

  @Post()
  create(
    @CurrentUser() user: RequestUser,
    @Body() body: CreateStoreDto,
  ) {
    return this.stores.create(user, body);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: RequestUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateStoreDto,
  ) {
    return this.stores.update(user, id, body);
  }

  @Delete(":id")
  remove(
    @CurrentUser() user: RequestUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.stores.remove(user, id);
  }
}
