import { Controller, Get, Headers, Inject } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { SkipTenantSlug } from "../../common/decorators/skip-tenant-slug.decorator";
import type { RequestUser } from "../../common/interfaces/request-user";
import { UsersService } from "./users.service";

@Controller("me")
@SkipTenantSlug()
export class UsersController {
  constructor(
    @Inject(UsersService) private readonly users: UsersService,
  ) {}

  @Get()
  async me(@CurrentUser() user: RequestUser) {
    return this.users.getProfile(user.userId);
  }

  @Get("context")
  async context(
    @CurrentUser() user: RequestUser,
    @Headers() headers: Record<string, string | string[] | undefined>,
  ) {
    return this.users.getWorkspaceContext(user.userId, headers);
  }
}
