import { Controller, Get, Inject, NotFoundException, Param } from "@nestjs/common";
import { Public } from "../../common/decorators/public.decorator";
import { normalizeTenantSlug } from "../../common/utils/tenant-slug.util";
import { PrismaService } from "../../database/prisma.service";

@Controller("public")
export class PublicController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get("tenants/:slug")
  async tenantBySlug(@Param("slug") slug: string) {
    const normalized = normalizeTenantSlug(slug);
    const business = await this.prisma.raw.business.findFirst({
      where: { slug: normalized },
      select: { name: true },
    });
    if (!business) {
      throw new NotFoundException("Tenant not found");
    }
    return { name: business.name };
  }
}
