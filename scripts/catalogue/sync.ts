// Applies the Selloza catalogue to the database if its version changed (run by deploy/deploy.sh).
//   npm run catalogue:sync              → import only when CATALOGUE_VERSION is newer
//   npm run catalogue:sync -- --force   → wipe products/categories and re-import now
import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../../src/generated/prisma/client";
import { syncCatalogue } from "../../prisma/catalogue-sync";

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./data/app.db" }) });

syncCatalogue(db, process.argv.includes("--force"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
