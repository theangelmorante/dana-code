import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { TenantGuard } from "../src/common/guards/tenant.guard";
import { PrismaService } from "../src/database/prisma.service";

describe("TenantGuard", () => {
  const cls = {
    get: jest.fn(),
    set: jest.fn(),
  } as unknown as ClsService;
  const prisma = {
    raw: {
      businessMembership: {
        findFirst: jest.fn(),
      },
    },
  } as unknown as PrismaService;

  beforeEach(() => {
    jest.clearAllMocks();
    (cls.get as jest.Mock).mockReturnValue("b1");
  });

  it("rejects when tenant CLS is missing", async () => {
    (cls.get as jest.Mock).mockReturnValue(undefined);
    const guard = new TenantGuard(cls, prisma);
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { userId: "u1", email: "a@b.com", isSystemAdmin: false },
          headers: {},
        }),
      }),
    };
    await expect(
      guard.canActivate(ctx as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("allows system admin when CLS tenant set", async () => {
    const guard = new TenantGuard(cls, prisma);
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: {
            userId: "u1",
            email: "a@b.com",
            isSystemAdmin: true,
          },
          headers: { "x-business-id": "b1" },
        }),
      }),
    };
    await expect(guard.canActivate(ctx as never)).resolves.toBe(true);
  });

  it("rejects when x-business-id mismatches CLS tenant", async () => {
    const guard = new TenantGuard(cls, prisma);
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: {
            userId: "u1",
            email: "a@b.com",
            isSystemAdmin: true,
          },
          headers: { "x-business-id": "other" },
        }),
      }),
    };
    await expect(guard.canActivate(ctx as never)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("rejects when membership missing", async () => {
    (
      prisma.raw.businessMembership.findFirst as jest.Mock
    ).mockResolvedValue(null);
    const guard = new TenantGuard(cls, prisma);
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: {
            userId: "u1",
            email: "a@b.com",
            isSystemAdmin: false,
          },
          headers: { "x-business-id": "b1" },
        }),
      }),
    };
    await expect(guard.canActivate(ctx as never)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
