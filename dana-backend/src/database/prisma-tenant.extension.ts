import { Prisma } from "@prisma/client";
import type { ClsService } from "nestjs-cls";
import { TENANT_CLS_KEY } from "./prisma.service";

/**
 * Injects tenant filters when CLS has tenantId (set by TenantSlugGuard from x-tenant-slug).
 */
export function createTenantExtension(cls: ClsService) {
  return Prisma.defineExtension({
    name: "tenant-scope",
    query: {
      business: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          if (operation === "create" || operation === "createMany") {
            return query(args);
          }
          const a = args as { where?: { id?: string } & object };
          return query({
            ...args,
            where: { ...a.where, id: tenantId },
          });
        },
      },
      store: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          return scopeByBusinessId(operation, args, query, tenantId);
        },
      },
      product: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          return scopeByBusinessId(operation, args, query, tenantId);
        },
      },
      productImage: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          return scopeByProductBusiness(operation, args, query, tenantId);
        },
      },
      businessMembership: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          return scopeByBusinessId(operation, args, query, tenantId);
        },
      },
      inventoryItem: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          return scopeByStoreBusiness(operation, args, query, tenantId);
        },
      },
      inventoryMovement: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          return scopeByStoreBusiness(operation, args, query, tenantId);
        },
      },
      sale: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          return scopeByBusinessId(operation, args, query, tenantId);
        },
      },
      saleLine: {
        async $allOperations({ operation, args, query }) {
          const tenantId = cls.get<string | undefined>(TENANT_CLS_KEY);
          if (!tenantId) return query(args);
          return scopeBySaleBusiness(operation, args, query, tenantId);
        },
      },
    },
  });
}

function scopeBySaleBusiness(
  operation: string,
  args: object,
  query: (a: object) => Promise<unknown>,
  businessId: string,
) {
  const scoped = { sale: { businessId } };
  if (operation === "findUnique" || operation === "findFirst") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "findMany" || operation === "count") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "create") {
    return query(args);
  }
  if (operation === "createMany") {
    return query(args);
  }
  if (operation === "update" || operation === "delete") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "updateMany" || operation === "deleteMany") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  return query(args);
}

function scopeByBusinessId(
  operation: string,
  args: object,
  query: (a: object) => Promise<unknown>,
  businessId: string,
) {
  if (operation === "findUnique" || operation === "findFirst") {
    const a = args as { where?: { id?: string; businessId?: string } };
    return query({
      ...args,
      where: { ...a.where, businessId },
    });
  }
  if (operation === "findMany" || operation === "count") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, businessId },
    });
  }
  if (operation === "create" || operation === "createMany") {
    const a = args as { data?: { businessId?: string } };
    if (operation === "createMany") {
      return query(args);
    }
    return query({
      ...args,
      data: { ...a.data, businessId },
    });
  }
  if (operation === "update" || operation === "delete") {
    const a = args as { where?: { id?: string; businessId?: string } };
    return query({
      ...args,
      where: { ...a.where, businessId },
    });
  }
  if (operation === "updateMany" || operation === "deleteMany") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, businessId },
    });
  }
  return query(args);
}

function scopeByProductBusiness(
  operation: string,
  args: object,
  query: (a: object) => Promise<unknown>,
  businessId: string,
) {
  const scoped = { product: { businessId } };
  if (operation === "findUnique" || operation === "findFirst") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "findMany" || operation === "count") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "create") {
    return query(args);
  }
  if (operation === "createMany") {
    return query(args);
  }
  if (operation === "update" || operation === "delete") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "updateMany" || operation === "deleteMany") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  return query(args);
}

function scopeByStoreBusiness(
  operation: string,
  args: object,
  query: (a: object) => Promise<unknown>,
  businessId: string,
) {
  const scoped = { store: { businessId } };
  if (operation === "findUnique" || operation === "findFirst") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "findMany" || operation === "count") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "create") {
    return query(args);
  }
  if (operation === "createMany") {
    return query(args);
  }
  if (operation === "update" || operation === "delete") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  if (operation === "updateMany" || operation === "deleteMany") {
    const a = args as { where?: object };
    return query({
      ...args,
      where: { ...a.where, ...scoped },
    });
  }
  return query(args);
}
