import { vi } from "vitest";

// "server-only" melempar error di luar server Next.js.
vi.mock("server-only", () => ({}));

// Service memakai prisma global; arahkan ke database tes.
vi.mock("@/server/db", async () => {
  const { createTestPrisma } = await import("./helpers/test-prisma");
  return { prisma: createTestPrisma() };
});

// Storage tes memakai folder sementara agar folder ./storage milik development tidak tersentuh.
vi.mock("@/server/storage", async () => {
  const { mkdtemp } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { LocalStorageProvider } = await import("@/server/storage/local-storage");
  const { buildStorageKey } = await import("@/server/storage/storage-key");

  const root = await mkdtemp(join(tmpdir(), "pg-test-storage-"));
  return { storage: new LocalStorageProvider(root), buildStorageKey };
});