import { randomUUID } from "node:crypto";

// Segmen folder: huruf, angka, "_" dan "-". Titik tidak diizinkan, jadi ".." mustahil lolos.
const FOLDER_SEGMENT = /^[a-z0-9][a-z0-9_-]*$/i;
const FILE_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{2,5}$/;

/** Contoh: buildStorageKey("letterheads", "png") -> "letterheads/<uuid>.png" */
export function buildStorageKey(folder: string, extension: string): string {
  const key = `${folder}/${randomUUID()}.${extension}`;
  assertValidStorageKey(key);
  return key;
}

export function assertValidStorageKey(key: string): void {
  const segments = key.split("/");
  const fileName = segments.pop() ?? "";
  const foldersValid = segments.length > 0 && segments.every((s) => FOLDER_SEGMENT.test(s));

  if (!foldersValid || !FILE_NAME.test(fileName)) {
    throw new Error(`Storage key tidak valid: ${key}`);
  }
}