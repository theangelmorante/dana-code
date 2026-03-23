import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { HEADER_BUSINESS_ID } from "@dana/shared";
import { PrismaService, TENANT_CLS_KEY } from "../../database/prisma.service";
import type { RequestUser } from "../interfaces/request-user";

/**
 * Ensures tenant CLS is set by `TenantSlugGuard` and optionally matches
 * `x-business-id` when the client sends it (defense in depth).
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{
      user?: RequestUser;
      headers: Record<string, string | string[] | undefined>;
    }>();
    const user = req.user;
    if (!user) {
      throw new ForbiddenException("User context required");
    }

    const tenantFromCls = this.cls.get<string | undefined>(TENANT_CLS_KEY);
    if (!tenantFromCls) {
      throw new BadRequestException(
        "Tenant context missing; send x-tenant-slug for this route",
      );
    }

    const raw = req.headers[HEADER_BUSINESS_ID] ?? req.headers["x-business-id"];
    const headerBiz = Array.isArray(raw) ? raw[0] : raw;
    if (
      headerBiz &&
      typeof headerBiz === "string" &&
      headerBiz !== tenantFromCls
    ) {
      throw new ForbiddenException(
        `${HEADER_BUSINESS_ID} does not match tenant from slug`,
      );
    }

    if (user.isSystemAdmin) {
      return true;
    }

    const membership = await this.prisma.raw.businessMembership.findFirst({
      where: {
        userId: user.userId,
        businessId: tenantFromCls,
        status: "ACTIVE",
      },
    });
    if (!membership) {
      throw new ForbiddenException("No access to this business");
    }
    return true;
  }
}
