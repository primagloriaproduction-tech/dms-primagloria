import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { assertValidStorageKey } from "./storage-key";
import type { StorageProvider } from "./storage.types";

export class LocalStorageProvider implements StorageProvider {
  constructor(private readonly rootDir: string) {}

  async put(key: string, data: Buffer): Promise<void> {
    const target = this.resolve(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data, { flag: "wx" }); // "wx": error jika file sudah ada
  }

  async get(key: string): Promise<Buffer | null> {
    try {
      return await readFile(this.resolve(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    await rm(this.resolve(key), { force: true });
  }

  private resolve(key: string): string {
    assertValidStorageKey(key);
    return path.join(this.rootDir, ...key.split("/"));
  }
}