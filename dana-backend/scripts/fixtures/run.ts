import { Command } from "commander";
import { PrismaClient } from "@prisma/client";
import { assertFixturesAllowed } from "./lib/env";
import { runProductsFixture } from "./products";
import { runSalesFixture } from "./sales";

async function main(): Promise<void> {
  assertFixturesAllowed();
  const prisma = new PrismaClient();
  try {
    const program = new Command()
      .name("dana-fixtures")
      .description("Optional development data generators (not for production)");

    program
      .command("products")
      .description("Create random catalog products and stock per store")
      .requiredOption("--business <slugOrId>", "Business slug or UUID")
      .option("--stores <csv>", "Store UUIDs, comma-separated (default: all)")
      .option("--count <n>", "Number of products", "10")
      .option("--qty-min <n>", "Min quantityOnHand per store", "5")
      .option("--qty-max <n>", "Max quantityOnHand per store", "80")
      .option("--unit-code <code>", "Force measure unit code (e.g. KG, UNIT)")
      .option(
        "--override-probability <p>",
        "Probability 0–1 for store displayName / salePriceOverride",
        "0",
      )
      .action(async (o) => {
        await runProductsFixture(prisma, {
          business: o.business,
          stores: o.stores,
          count: Number.parseInt(o.count, 10),
          qtyMin: Number.parseInt(o.qtyMin, 10),
          qtyMax: Number.parseInt(o.qtyMax, 10),
          unitCode: o.unitCode,
          overrideProbability: Number.parseFloat(o.overrideProbability),
        });
      });

    program
      .command("sales")
      .description("Create random Sales + lines (last year if no range)")
      .requiredOption("--business <slugOrId>", "Business slug or UUID")
      .option("--stores <csv>", "Store UUIDs (default: all)")
      .option("--from <iso>", "Interval start (ISO 8601)")
      .option("--to <iso>", "Interval end (default: now)")
      .option("--num-sales <n>", "How many sales to attempt", "50")
      .option("--max-lines <n>", "Max products per sale", "5")
      .action(async (o) => {
        await runSalesFixture(prisma, {
          business: o.business,
          stores: o.stores,
          from: o.from ? new Date(o.from) : undefined,
          to: o.to ? new Date(o.to) : undefined,
          numSales: Number.parseInt(o.numSales, 10),
          maxLinesPerSale: Number.parseInt(o.maxLines, 10),
        });
      });

    await program.parseAsync(process.argv);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
