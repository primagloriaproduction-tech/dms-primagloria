import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function resolveTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL belum diisi di .env");

  const databaseName = new URL(url).pathname.replace("/", "");
  if (!databaseName.endsWith("_test")) {
    // Pengaman: tes integrasi menghapus data, jangan pernah mengarah ke database development.
    throw new Error(`Nama database tes harus berakhiran "_test", ditemukan "${databaseName}".`);
  }
  return url;
}

export function createTestPrisma() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: resolveTestDatabaseUrl() }),
  });
}