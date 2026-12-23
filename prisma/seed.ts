import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/server/auth/password";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function seedAdmin() {
  const name = process.env.SEED_ADMIN_NAME ?? "Administrator";
  const email = (process.env.SEED_ADMIN_EMAIL ?? "").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";

  if (!email) throw new Error("SEED_ADMIN_EMAIL belum diisi");
  if (password.length < 10) throw new Error("SEED_ADMIN_PASSWORD minimal 10 karakter");

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, emailVerified: true, role: "ADMIN", isActive: true },
  });

  const credential = await prisma.account.findFirst({
    where: { userId: user.id, providerId: "credential" },
  });

  if (!credential) {
    await prisma.account.create({
      data: {
        accountId: user.id,
        providerId: "credential",
        userId: user.id,
        password: await hashPassword(password),
      },
    });
  }

  console.log(`✔ Admin siap: ${email}`);
}

async function seedCompanyProfile() {
  await prisma.companyProfile.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      companyName: "Prima Gloria",
      address: "PENDING - lengkapi di Pengaturan Perusahaan",
    },
  });
  console.log("✔ CompanyProfile siap (placeholder)");
}

// PENDING KONFIRMASI BISNIS: format nomor resmi belum disahkan (PRD bagian 3.2 & 11).
// Nilai di bawah hanya contoh awal dan dapat diubah di Pengaturan Penomoran.
async function seedNumbering() {
  const configs = [
    { documentType: "PURCHASE_ORDER", prefix: "PO" },
    { documentType: "BAST", prefix: "BAST" },
  ] as const;

  for (const c of configs) {
    await prisma.numberingConfig.upsert({
      where: { documentType: c.documentType },
      update: {},
      create: {
        documentType: c.documentType,
        prefix: c.prefix,
        formatTemplate: "{PREFIX}/PG/{YYYY}/{SEQ}",
        padding: 4,
        resetPolicy: "YEARLY",
      },
    });
  }
  console.log("✔ NumberingConfig siap (PENDING konfirmasi)");
}

async function main() {
  await seedAdmin();
  await seedCompanyProfile();
  await seedNumbering();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());