import "server-only";
import path from "node:path";
import { env } from "@/server/env";
import { LocalStorageProvider } from "./local-storage";
import type { StorageProvider } from "./storage.types";

// Driver produksi ditambahkan setelah keputusan hosting (D-2). Pemanggil cukup memakai `storage`.
export const storage: StorageProvider = new LocalStorageProvider(
  path.resolve(process.cwd(), env.STORAGE_LOCAL_DIR),
);

export { buildStorageKey } from "./storage-key";