import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const email = process.env.DAVWALLAH_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.DAVWALLAH_ADMIN_PASSWORD;
const prisma = new PrismaClient();
async function main() {
  if (!email || !password || password.length < 14) {
    throw new Error("Set DAVWALLAH_ADMIN_EMAIL and DAVWALLAH_ADMIN_PASSWORD (at least 14 characters) for this one-time command.");
  }
  try {
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) throw new Error("An admin with that email already exists.");
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.adminUser.create({ data: { email, passwordHash, role: "SUPER_ADMIN" } });
    console.log(`Created the initial super admin for ${email}. Clear the bootstrap environment variables now.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
