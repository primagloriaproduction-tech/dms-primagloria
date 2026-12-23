import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalStorageProvider } from "@/server/storage/local-storage";

let rootDir: string;
let storage: LocalStorageProvider;

beforeEach(async () => {
  rootDir = await mkdtemp(path.join(os.tmpdir(), "pg-storage-"));
  storage = new LocalStorageProvider(rootDir);
});

afterEach(async () => {
  await rm(rootDir, { recursive: true, force: true });
});

describe("LocalStorageProvider", () => {
  it("menyimpan lalu membaca file yang sama", async () => {
    const key = `letterheads/${randomUUID()}.png`;
    await storage.put(key, Buffer.from("isi-file"));

    expect((await storage.get(key))?.toString()).toBe("isi-file");
  });

  it("mengembalikan null untuk file yang tidak ada", async () => {
    expect(await storage.get(`company/${randomUUID()}.png`)).toBeNull();
  });

  it("menolak menimpa file yang sudah ada", async () => {
    const key = `company/${randomUUID()}.png`;
    await storage.put(key, Buffer.from("asli"));

    await expect(storage.put(key, Buffer.from("timpa"))).rejects.toThrow();
    expect((await storage.get(key))?.toString()).toBe("asli");
  });

  it("menghapus file dan aman dipanggil dua kali", async () => {
    const key = `company/${randomUUID()}.png`;
    await storage.put(key, Buffer.from("x"));

    await storage.delete(key);
    await storage.delete(key);

    expect(await storage.get(key)).toBeNull();
  });
});