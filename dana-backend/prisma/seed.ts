/**
 * Development-only database seed (Friends + The Big Bang Theory themed).
 * Run: pnpm exec prisma db seed (from dana-backend)
 *
 * Safety: refuses production unless DANA_ALLOW_SEED=true.
 *
 * Optional: set DANA_SEED_SAMPLE_SALES=true to generate extra random sales
 * (soldByUserId + unitCostAtSale) for dashboard demos after base seed.
 */
import {
  Prisma,
  PrismaClient,
  BusinessMembershipRole,
  InventoryMovementReason,
  MembershipStatus,
} from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { runSalesFixture } from "../scripts/fixtures/sales";

const prisma = new PrismaClient();

const MEASURE_SEED = [
  { code: "UNIT", label: "Unit", symbol: "ea" },
  { code: "G", label: "Gram", symbol: "g" },
  { code: "KG", label: "Kilogram", symbol: "kg" },
  { code: "L", label: "Liter", symbol: "L" },
  { code: "ML", label: "Milliliter", symbol: "mL" },
  { code: "OZ", label: "Ounce", symbol: "oz" },
  { code: "LB", label: "Pound", symbol: "lb" },
] as const;

async function seedMeasureUnits(): Promise<void> {
  for (const row of MEASURE_SEED) {
    await prisma.measureUnit.upsert({
      where: { code: row.code },
      create: { code: row.code, label: row.label, symbol: row.symbol },
      update: { label: row.label, symbol: row.symbol },
    });
  }
}

async function unitId(code: string): Promise<string> {
  const u = await prisma.measureUnit.findUnique({ where: { code } });
  if (!u) throw new Error(`MeasureUnit missing: ${code}`);
  return u.id;
}

function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 12);
}

function assertDevOrExplicitAllowSeed(): void {
  const nodeEnv = process.env.NODE_ENV;
  const allow = process.env.DANA_ALLOW_SEED === "true";
  if (nodeEnv === "production" && !allow) {
    console.error(
      "[seed] Refusing to run in NODE_ENV=production without DANA_ALLOW_SEED=true",
    );
    process.exit(1);
  }
}

async function wipeDevData(): Promise<void> {
  await prisma.$transaction([
    prisma.saleLine.deleteMany(),
    prisma.sale.deleteMany(),
    prisma.inventoryMovement.deleteMany(),
    prisma.inventoryItem.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.storeUserAccess.deleteMany(),
    prisma.businessMembership.deleteMany(),
    prisma.productImage.deleteMany(),
    prisma.product.deleteMany(),
    prisma.store.deleteMany(),
    prisma.business.deleteMany(),
    prisma.measureUnit.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

async function main(): Promise<void> {
  assertDevOrExplicitAllowSeed();

  console.log("[seed] Clearing existing data (dev seed)…");
  await wipeDevData();

  await seedMeasureUnits();
  const unit = await unitId("UNIT");
  const unitMl = await unitId("ML");

  // --- Platform super admin (no business membership required) ---
  const admin = await prisma.user.create({
    data: {
      email: "admin@dana.local",
      passwordHash: hashPassword("Admin12345!"),
      cognitoSub: "seed-admin-dana-platform",
      displayName: "DANA Platform Admin",
      isSystemAdmin: true,
    },
  });

  // --- Users: Central Perk (Friends) ---
  const monica = await prisma.user.create({
    data: {
      email: "monica.geller@central-perk.seed",
      passwordHash: hashPassword("Monica12345!"),
      cognitoSub: "seed-friends-monica",
      displayName: "Monica Geller",
    },
  });
  const rachel = await prisma.user.create({
    data: {
      email: "rachel.green@central-perk.seed",
      passwordHash: hashPassword("Rachel12345!"),
      cognitoSub: "seed-friends-rachel",
      displayName: "Rachel Green",
    },
  });
  const ross = await prisma.user.create({
    data: {
      email: "ross.geller@central-perk.seed",
      passwordHash: hashPassword("Ross12345!"),
      cognitoSub: "seed-friends-ross",
      displayName: "Ross Geller",
    },
  });
  const joey = await prisma.user.create({
    data: {
      email: "joey.tribbiani@central-perk.seed",
      passwordHash: hashPassword("Joey12345!"),
      cognitoSub: "seed-friends-joey",
      displayName: "Joey Tribbiani",
    },
  });
  const chandler = await prisma.user.create({
    data: {
      email: "chandler.bing@central-perk.seed",
      cognitoSub: "seed-friends-chandler",
      displayName: "Chandler Bing",
    },
  });
  const phoebe = await prisma.user.create({
    data: {
      email: "phoebe.buffay@central-perk.seed",
      cognitoSub: "seed-friends-phoebe",
      displayName: "Phoebe Buffay",
    },
  });

  // --- Users: Comic Center (TBBT) ---
  const sheldon = await prisma.user.create({
    data: {
      email: "sheldon.cooper@comic-center.seed",
      cognitoSub: "seed-tbbt-sheldon",
      displayName: "Sheldon Cooper",
    },
  });
  const leonard = await prisma.user.create({
    data: {
      email: "leonard.hofstadter@comic-center.seed",
      passwordHash: hashPassword("Leonard12345!"),
      cognitoSub: "seed-tbbt-leonard",
      displayName: "Leonard Hofstadter",
    },
  });
  const penny = await prisma.user.create({
    data: {
      email: "penny@comic-center.seed",
      passwordHash: hashPassword("Penny12345!"),
      cognitoSub: "seed-tbbt-penny",
      displayName: "Penny",
    },
  });
  const howard = await prisma.user.create({
    data: {
      email: "howard.wolowitz@comic-center.seed",
      passwordHash: hashPassword("Howard12345!"),
      cognitoSub: "seed-tbbt-howard",
      displayName: "Howard Wolowitz",
    },
  });
  const raj = await prisma.user.create({
    data: {
      email: "raj.koothrappali@comic-center.seed",
      cognitoSub: "seed-tbbt-raj",
      displayName: "Raj Koothrappali",
    },
  });

  // --- Businesses ---
  const centralPerk = await prisma.business.create({
    data: {
      name: "Central Perk",
      slug: "central-perk",
    },
  });

  const comicCenter = await prisma.business.create({
    data: {
      name: "The Comic Center of Pasadena",
      slug: "comic-center-pasadena",
    },
  });

  // --- Memberships ---
  await prisma.businessMembership.createMany({
    data: [
      {
        userId: monica.id,
        businessId: centralPerk.id,
        role: BusinessMembershipRole.OWNER,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: rachel.id,
        businessId: centralPerk.id,
        role: BusinessMembershipRole.MANAGER,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: ross.id,
        businessId: centralPerk.id,
        role: BusinessMembershipRole.STAFF,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: joey.id,
        businessId: centralPerk.id,
        role: BusinessMembershipRole.STAFF,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: chandler.id,
        businessId: centralPerk.id,
        role: BusinessMembershipRole.STAFF,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: phoebe.id,
        businessId: centralPerk.id,
        role: BusinessMembershipRole.STAFF,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: sheldon.id,
        businessId: comicCenter.id,
        role: BusinessMembershipRole.OWNER,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: leonard.id,
        businessId: comicCenter.id,
        role: BusinessMembershipRole.MANAGER,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: penny.id,
        businessId: comicCenter.id,
        role: BusinessMembershipRole.STAFF,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: howard.id,
        businessId: comicCenter.id,
        role: BusinessMembershipRole.STAFF,
        status: MembershipStatus.ACTIVE,
      },
      {
        userId: raj.id,
        businessId: comicCenter.id,
        role: BusinessMembershipRole.STAFF,
        status: MembershipStatus.ACTIVE,
      },
    ],
  });

  // --- Stores (2+ each) ---
  const cpMain = await prisma.store.create({
    data: {
      businessId: centralPerk.id,
      name: "West Village Flagship",
      addressLine1: "90 Bedford St",
      city: "New York",
      countryCode: "US",
      latitude: 40.7328,
      longitude: -74.0057,
    },
  });
  const cpBrooklyn = await prisma.store.create({
    data: {
      businessId: centralPerk.id,
      name: "Brooklyn Heights Pop-up",
      addressLine1: "102 Montague St",
      city: "Brooklyn",
      countryCode: "US",
      latitude: 40.6965,
      longitude: -73.9969,
    },
  });

  const ccMain = await prisma.store.create({
    data: {
      businessId: comicCenter.id,
      name: "Pasadena Main Store",
      addressLine1: "2311 N Los Robles Ave",
      city: "Pasadena",
      countryCode: "US",
      latitude: 34.1478,
      longitude: -118.1445,
    },
  });
  const ccCampus = await prisma.store.create({
    data: {
      businessId: comicCenter.id,
      name: "Caltech Campus Kiosk",
      addressLine1: "1200 E California Blvd",
      city: "Pasadena",
      countryCode: "US",
      latitude: 34.1377,
      longitude: -118.1253,
    },
  });

  // --- Products Central Perk ---
  const cpProducts = await prisma.$transaction([
    prisma.product.create({
      data: {
        businessId: centralPerk.id,
        sku: "CP-ESP-001",
        name: "House Espresso",
        description: "Signature Central Perk roast",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("0.85"),
        salePrice: new Prisma.Decimal("3.50"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: centralPerk.id,
        sku: "CP-LAT-002",
        name: "Caffe Latte",
        description: "Steamed milk & espresso",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("1.05"),
        salePrice: new Prisma.Decimal("4.75"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: centralPerk.id,
        sku: "CP-MUF-003",
        name: "Blueberry Muffin",
        description: "Monica-approved recipe",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("0.95"),
        salePrice: new Prisma.Decimal("3.25"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: centralPerk.id,
        sku: "CP-SAN-004",
        name: "Turkey Club Sandwich",
        description: "Joey’s usual (when in stock)",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("3.40"),
        salePrice: new Prisma.Decimal("8.90"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: centralPerk.id,
        sku: "CP-MUG-005",
        name: "Central Perk Logo Mug",
        description: "Retail merchandise",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("4.50"),
        salePrice: new Prisma.Decimal("14.00"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: centralPerk.id,
        sku: "CP-SMO-006",
        name: "Seasonal Fruit Smoothie",
        description: "Phoebe’s seasonal blend",
        measureUnitId: unitMl,
        purchasePrice: new Prisma.Decimal("1.80"),
        salePrice: new Prisma.Decimal("6.25"),
      },
    }),
  ]);

  // --- Products TBBT ---
  const tbbtProducts = await prisma.$transaction([
    prisma.product.create({
      data: {
        businessId: comicCenter.id,
        sku: "TBBT-COMIC-001",
        name: "The Flash #1 (reprint)",
        description: "Leonard’s pride and joy",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("2.50"),
        salePrice: new Prisma.Decimal("12.99"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: comicCenter.id,
        sku: "TBBT-FIG-002",
        name: "Batman Collectible Figure",
        description: "Mint in box — do not touch without gloves",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("18.00"),
        salePrice: new Prisma.Decimal("49.99"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: comicCenter.id,
        sku: "TBBT-DICE-003",
        name: "D&D Polyhedral Dice Set",
        description: "Howard-approved critical hit odds not included",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("4.25"),
        salePrice: new Prisma.Decimal("14.50"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: comicCenter.id,
        sku: "TBBT-RPG-004",
        name: "Pathfinder Core Rulebook",
        description: "For late-night campaigns",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("22.00"),
        salePrice: new Prisma.Decimal("59.99"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: comicCenter.id,
        sku: "TBBT-ST-005",
        name: "Star Trek Phaser Replica",
        description: "Stun setting only",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("15.00"),
        salePrice: new Prisma.Decimal("39.99"),
      },
    }),
    prisma.product.create({
      data: {
        businessId: comicCenter.id,
        sku: "TBBT-CCG-006",
        name: "Mystery Trading Card Booster",
        description: "Penny sold three last Tuesday",
        measureUnitId: unit,
        purchasePrice: new Prisma.Decimal("2.10"),
        salePrice: new Prisma.Decimal("5.99"),
      },
    }),
  ]);

  await prisma.productImage.createMany({
    data: [
      {
        productId: cpProducts[0]!.id,
        url: "https://images.unsplash.com/photo-1510591509098-f4fdc6d476ff?w=400",
        sortOrder: 0,
      },
      {
        productId: cpProducts[1]!.id,
        url: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400",
        sortOrder: 0,
      },
      {
        productId: tbbtProducts[0]!.id,
        url: "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=400",
        sortOrder: 0,
      },
    ],
  });

  async function seedInventoryAndHistory(
    storeAId: string,
    storeBId: string,
    products: { id: string }[],
  ): Promise<void> {
    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      const storeId = i % 2 === 0 ? storeAId : storeBId;
      const qty = 20 + i * 3;
      const reorder = 5 + i;
      await prisma.inventoryItem.create({
        data: {
          storeId,
          productId: p.id,
          quantityOnHand: qty,
          reorderPoint: reorder,
        },
      });
    }
  }

  await seedInventoryAndHistory(cpMain.id, cpBrooklyn.id, cpProducts);
  await seedInventoryAndHistory(ccMain.id, ccCampus.id, tbbtProducts);

  await prisma.inventoryItem.updateMany({
    where: { storeId: cpMain.id, productId: cpProducts[0].id },
    data: {
      displayName: "Signature Espresso (West Village)",
      salePriceOverride: new Prisma.Decimal("3.95"),
    },
  });

  // --- StoreUserAccess (MANAGER/STAFF: explicit rows; OWNER needs none) ---
  await prisma.storeUserAccess.createMany({
    data: [
      { userId: rachel.id, storeId: cpMain.id },
      { userId: ross.id, storeId: cpMain.id },
      { userId: ross.id, storeId: cpBrooklyn.id },
      { userId: leonard.id, storeId: ccMain.id },
      { userId: penny.id, storeId: ccMain.id },
      { userId: penny.id, storeId: ccCampus.id },
    ],
  });

  // --- Movement history (past dates) ---
  const movementTime = (iso: string) => new Date(iso);

  // Historical movements (reporting). Current on-hand is stored on inventory_items above.
  await prisma.inventoryMovement.createMany({
    data: [
      {
        storeId: cpMain.id,
        productId: cpProducts[0].id,
        delta: -12,
        reason: InventoryMovementReason.SALE,
        note: "Morning rush — Gunther’s shift",
        createdAt: movementTime("2024-10-01T14:30:00Z"),
      },
      {
        storeId: cpMain.id,
        productId: cpProducts[1].id,
        delta: -8,
        reason: InventoryMovementReason.SALE,
        createdAt: movementTime("2024-10-02T16:00:00Z"),
      },
      {
        storeId: cpBrooklyn.id,
        productId: cpProducts[2].id,
        delta: 40,
        reason: InventoryMovementReason.RESTOCK,
        note: "Supplier delivery",
        createdAt: movementTime("2024-10-03T09:15:00Z"),
      },
      {
        storeId: cpBrooklyn.id,
        productId: cpProducts[3].id,
        delta: -3,
        reason: InventoryMovementReason.SALE,
        createdAt: movementTime("2024-10-04T18:45:00Z"),
      },
      {
        storeId: cpMain.id,
        productId: cpProducts[4].id,
        delta: -2,
        reason: InventoryMovementReason.SALE,
        createdAt: movementTime("2024-10-05T11:20:00Z"),
      },
      {
        storeId: cpMain.id,
        productId: cpProducts[0].id,
        delta: 50,
        reason: InventoryMovementReason.RESTOCK,
        createdAt: movementTime("2024-10-06T08:00:00Z"),
      },
      {
        storeId: cpMain.id,
        productId: cpProducts[5].id,
        delta: -1,
        reason: InventoryMovementReason.ADJUSTMENT,
        note: "Sample tasting",
        createdAt: movementTime("2024-10-07T13:10:00Z"),
      },
      {
        storeId: ccMain.id,
        productId: tbbtProducts[0].id,
        delta: -1,
        reason: InventoryMovementReason.SALE,
        note: "Sheldon approved the bagging technique",
        createdAt: movementTime("2024-09-15T17:00:00Z"),
      },
      {
        storeId: ccMain.id,
        productId: tbbtProducts[1].id,
        delta: 10,
        reason: InventoryMovementReason.RESTOCK,
        createdAt: movementTime("2024-09-18T10:00:00Z"),
      },
      {
        storeId: ccCampus.id,
        productId: tbbtProducts[2].id,
        delta: -4,
        reason: InventoryMovementReason.SALE,
        createdAt: movementTime("2024-09-20T12:30:00Z"),
      },
      {
        storeId: ccCampus.id,
        productId: tbbtProducts[3].id,
        delta: -1,
        reason: InventoryMovementReason.SALE,
        createdAt: movementTime("2024-09-22T19:00:00Z"),
      },
      {
        storeId: ccMain.id,
        productId: tbbtProducts[4].id,
        delta: 6,
        reason: InventoryMovementReason.TRANSFER,
        note: "From back storage to floor",
        createdAt: movementTime("2024-09-25T09:45:00Z"),
      },
      {
        storeId: ccMain.id,
        productId: tbbtProducts[5].id,
        delta: -7,
        reason: InventoryMovementReason.SALE,
        createdAt: movementTime("2024-09-28T15:20:00Z"),
      },
    ],
  });

  if (process.env.DANA_SEED_SAMPLE_SALES === "true") {
    const to = new Date();
    const from = new Date(to.getTime() - 270 * 24 * 60 * 60 * 1000);
    await runSalesFixture(prisma, {
      business: centralPerk.slug,
      numSales: 100,
      maxLinesPerSale: 4,
      from,
      to,
    });
    await runSalesFixture(prisma, {
      business: comicCenter.slug,
      numSales: 60,
      maxLinesPerSale: 3,
      from,
      to,
    });
    console.log("[seed] Sample sales generated (DANA_SEED_SAMPLE_SALES=true).");
  }

  await prisma.auditLog.createMany({
    data: [
      {
        userId: admin.id,
        businessId: centralPerk.id,
        action: "SEED_COMPLETED",
        metadata: { business: "Central Perk" },
      },
      {
        userId: admin.id,
        businessId: comicCenter.id,
        action: "SEED_COMPLETED",
        metadata: { business: "Comic Center" },
      },
    ],
  });

  console.log("[seed] Done.");
  console.log("[seed] Platform admin:", admin.email, "(isSystemAdmin=true)");
  console.log("[seed] Businesses:", centralPerk.name, "|", comicCenter.name);
  console.log(
    "[seed] Email/password demo: monica.geller@central-perk.seed / Monica12345!",
  );
  console.log(
    "[seed] Store access: rachel (MANAGER, 1 store), ross (STAFF, 2), joey (STAFF, 0); leonard (MANAGER, 1), penny (STAFF, 2), howard (STAFF, 0).",
  );
  console.log("[seed] Admin login:", admin.email, "/ Admin12345!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
