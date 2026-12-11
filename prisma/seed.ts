// Seeds the database: first admin, settings defaults, page SEO and the Selloza catalogue.
//   npm run db:seed   → safe to re-run; the catalogue is (re)imported only when CATALOGUE_VERSION changes
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { parseSettingsGroup, SETTINGS_KEYS } from "../src/lib/settings-schema";
import { syncCatalogue } from "./catalogue-sync";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./data/app.db" }),
});

async function main() {
  if ((await db.adminUser.count()) === 0) {
    const email = (process.env.SEED_ADMIN_EMAIL || "admin@sellozasanitaryware.com").toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
    await db.adminUser.create({
      data: { email, name: process.env.SEED_ADMIN_NAME || "Site Admin", role: "SUPER_ADMIN", passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log(`• Created super admin ${email}`);
  }

  // Settings: write defaults only for groups that don't exist yet (never overwrite admin edits)
  for (const key of SETTINGS_KEYS) {
    const exists = await db.setting.findUnique({ where: { key } });
    if (!exists) await db.setting.create({ data: { key, value: parseSettingsGroup(key, {}) } });
  }
  await db.pageSeo.upsert({ where: { path: "/" }, update: {}, create: { path: "/" } });
  console.log("• Settings defaults ensured");

  await syncCatalogue(db, process.argv.includes("--force"));
}

main()
  .then(() => console.log("✓ Seed complete"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
