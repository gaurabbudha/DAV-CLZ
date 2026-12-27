// Runs during Netlify builds: applies migrations, adds the starting categories,
// and creates the first super admin when the bootstrap variables are set.
import "dotenv/config";
import { execFileSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import { migrationDatabaseUrl } from "../lib/database-url";

// Explains common mistakes without printing any part of the values.
function assertUsable(value: string) {
  let url: URL;
  try { url = new URL(value); } catch { throw new Error("DATABASE_URL is not a valid connection string. If the password contains symbols such as @ or #, URL-encode them or reset it to letters and numbers."); }
  if (/[[\]]|%5B|%5D|YOUR-PASSWORD/i.test(url.password)) throw new Error("The password in DATABASE_URL still has the [square brackets] or placeholder from Supabase. Remove the brackets and use the real password.");
  if (/\.supabase\.co$/.test(url.hostname)) throw new Error("DATABASE_URL uses Supabase's direct address, which is IPv6-only and unreachable from Netlify. In Supabase, click Connect and use the Transaction pooler string.");
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
}

async function main() {
  const url = migrationDatabaseUrl();
  if (!url) {
    console.warn("DATABASE_URL is not set, so database setup was skipped. Pages that read data will show errors.");
    return;
  }
  assertUsable(url);

  const prisma = new PrismaClient({ datasourceUrl: url });
  const run = (...args: string[]) => execFileSync("pnpm", ["exec", ...args], { stdio: "inherit", env: { ...process.env, DATABASE_URL: url } });
  try {
    // Previews share the live database, so they may fill an empty one but never change an existing schema.
    const [{ ready }] = await prisma.$queryRaw<{ ready: boolean }[]>`SELECT to_regclass('public."AdminUser"') IS NOT NULL AS ready`;
    if (ready && process.env.CONTEXT !== "production") {
      console.log("The database is already set up. Only production deploys apply new migrations.");
    } else {
      run("prisma", "migrate", "deploy");
      run("tsx", "prisma/seed.ts");
    }

    if (process.env.DAVWALLAH_ADMIN_EMAIL && process.env.DAVWALLAH_ADMIN_PASSWORD && await prisma.adminUser.count() === 0) {
      if (process.env.DAVWALLAH_ADMIN_PASSWORD.length < 14) console.warn("DAVWALLAH_ADMIN_PASSWORD must contain at least 14 characters, so the first admin account was not created. Replace it and deploy again.");
      else run("tsx", "scripts/create-admin.ts");
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
