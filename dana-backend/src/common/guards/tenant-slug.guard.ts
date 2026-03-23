import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ClsService } from "nestjs-cls";
import { HEADER_BUSINESS_ID, HEADER_TENANT_SLUG } from "@dana/shared";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { SKIP_TENANT_SLUG_KEY } from "../decorators/skip-tenant-slug.decorator";
import type { RequestUser } from "../interfaces/request-user";
import {
  normalizeTenantSlug,
  tenantSlugFromHost,
} from "../utils/tenant-slug.util";
import { PrismaService, TENANT_CLS_KEY } from "../../database/prisma.service";

function headerValue(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined {
  const v = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(v)) return v[0];
  return typeof v === "string" ? v : undefined;
}

@Injectable()
export class TenantSlugGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const skipSlug = this.reflector.getAllAndOverride<boolean>(
      SKIP_TENANT_SLUG_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (skipSlug) {
      return true;
    }

    const req = context.switchToHttp().getRequest<{
      user?: RequestUser;
      headers: Record<string, string | string[] | undefined>;
    }>();
    const user = req.user;
    if (!user) {
      return true;
    }

    let slug =
      headerValue(req.headers, HEADER_TENANT_SLUG) ??
      headerValue(req.headers, "x-tenant-slug");
    if (!slug) {
      const forwarded = headerValue(req.headers, "x-forwarded-host");
      if (forwarded) {
        const host = forwarded.split(",")[0]?.trim().split(":")[0] ?? "";
        const fromHost = tenantSlugFromHost(host);
        if (fromHost) slug = fromHost;
      }
    }

    if (!slug || !slug.trim()) {
      throw new BadRequestException(
        `Missing ${HEADER_TENANT_SLUG} (tenant cannot be inferred from API host in dev)`,
      );
    }

    const normalized = normalizeTenantSlug(slug);
    const business = await this.prisma.raw.business.findFirst({
      where: { slug: normalized },
    });
    if (!business) {
      throw new BadRequestException("Unknown tenant slug");
    }

    if (!user.isSystemAdmin) {
      const membership = await this.prisma.raw.businessMembership.findFirst({
        where: {
          userId: user.userId,
          businessId: business.id,
          status: "ACTIVE",
        },
      });
      if (!membership) {
        throw new ForbiddenException("No access to this tenant");
      }
    }

    const headerBiz = headerValue(req.headers, HEADER_BUSINESS_ID);
    if (
      headerBiz &&
      typeof headerBiz === "string" &&
      headerBiz !== business.id
    ) {
      throw new BadRequestException(
        `${HEADER_BUSINESS_ID} does not match resolved tenant from slug`,
      );
    }

    this.cls.set(TENANT_CLS_KEY, business.id);
    return true;
  }
}
