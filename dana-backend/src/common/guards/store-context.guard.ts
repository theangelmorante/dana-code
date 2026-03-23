import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import {
  HEADER_STORE_ID,
  HEADER_STORE_SCOPE,
  STORE_SCOPE_ALL,
} from "@dana/shared";
import type { RequestUser } from "../interfaces/request-user";
import { StoreAccessService } from "../services/store-access.service";
import {
  PrismaService,
  STORE_FILTER_IDS_CLS_KEY,
  STORE_SCOPE_ALL_CLS_KEY,
  TENANT_CLS_KEY,
} from "../../database/prisma.service";

function headerValue(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined {
  const v = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(v)) return v[0];
  return typeof v === "string" ? v : undefined;
}

@Injectable()
export class StoreContextGuard implements CanActivate {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(StoreAccessService) private readonly storeAccess: StoreAccessService,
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

    const tenantId = this.cls.get<string | undefined>(TENANT_CLS_KEY);
    if (!tenantId) {
      throw new BadRequestException("Tenant context required before store scope");
    }

    const { ids: allowedIds, canSelectAllStores } =
      await this.storeAccess.getAccessibleStores(
        user.userId,
        tenantId,
        user.isSystemAdmin,
      );

    if (allowedIds.length === 0) {
      throw new ForbiddenException("No store access in this business");
    }

    const scopeRaw = headerValue(req.headers, HEADER_STORE_SCOPE);
    const storeIdRaw = headerValue(req.headers, HEADER_STORE_ID);

    const wantsAll =
      scopeRaw !== undefined &&
      scopeRaw.trim().toLowerCase() === STORE_SCOPE_ALL;

    if (wantsAll && storeIdRaw?.trim()) {
      throw new BadRequestException(
        `Use either ${HEADER_STORE_SCOPE}: ${STORE_SCOPE_ALL} or ${HEADER_STORE_ID}, not both`,
      );
    }

    let scopeAll = false;
    let filterIds: string[];

    if (wantsAll) {
      if (!canSelectAllStores) {
        throw new ForbiddenException(
          "Not allowed to use all stores in this business",
        );
      }
      scopeAll = true;
      filterIds = [...allowedIds];
    } else if (storeIdRaw?.trim()) {
      const sid = storeIdRaw.trim();
      if (!allowedIds.includes(sid)) {
        throw new ForbiddenException("Store not allowed for this user");
      }
      scopeAll = false;
      filterIds = [sid];
    } else if (canSelectAllStores) {
      scopeAll = true;
      filterIds = [...allowedIds];
    } else if (allowedIds.length === 1) {
      scopeAll = false;
      filterIds = [allowedIds[0]!];
    } else {
      throw new BadRequestException(
        `Missing ${HEADER_STORE_ID} or ${HEADER_STORE_SCOPE}: ${STORE_SCOPE_ALL}`,
      );
    }

    for (const id of filterIds) {
      const ok = await this.prisma.raw.store.findFirst({
        where: { id, businessId: tenantId },
        select: { id: true },
      });
      if (!ok) {
        throw new BadRequestException("Invalid store for tenant");
      }
    }

    this.cls.set(STORE_SCOPE_ALL_CLS_KEY, scopeAll);
    this.cls.set(STORE_FILTER_IDS_CLS_KEY, filterIds);
    return true;
  }
}
