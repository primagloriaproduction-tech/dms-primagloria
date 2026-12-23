import "server-only";
import Decimal from "decimal.js";
import { recordAudit } from "@/features/audit/audit.service";
import { diffFields } from "@/lib/diff";
import { sha256Hex } from "@/lib/hash";
import { prisma } from "@/server/db";
import { isForeignKeyViolation, isUniqueViolation } from "@/server/db-errors";
import { AppError, ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import { buildStorageKey, storage } from "@/server/storage";
import { processImage } from "@/server/uploads/image-processing";
import { validateImageUpload } from "@/server/uploads/image-upload";
import {
  LETTERHEAD_IMAGE_LIMITS,
  LETTERHEAD_MAX_BYTES,
  LETTERHEAD_STORAGE_FOLDER,
  ONE_OFF_LETTERHEAD_NAME,
} from "../letterhead.constants";
import { toLetterheadView } from "../letterhead.mapper";
import type { LetterheadView } from "../letterhead.types";
import {
  clearDefaultExcept,
  deleteLetterheadById,
  findLetterheadById,
  findLibraryLetterheads,
  insertLetterhead,
  updateLetterhead,
} from "../repositories/letterhead.repository";
import type { LetterheadSettingsInput, LetterheadUploadInput } from "../schemas/letterhead.schema";

const ENTITY_TYPE = "BastLetterhead";
const SETTINGS_FIELDS = ["name", "widthMm", "alignment", "marginTopMm", "gapBottomMm"] as const;

const defaultConflictError = () =>
  new ConflictError("Kop default sedang diubah pengguna lain. Coba lagi.");

const toMm = (value: string) => new Decimal(value).toFixed(2);

async function getLetterheadOrThrow(id: string) {
  const letterhead = await findLetterheadById(id);
  if (!letterhead) throw new NotFoundError("Kop surat tidak ditemukan.");
  return letterhead;
}

async function removeStoredFile(storageKey: string) {
  try {
    await storage.delete(storageKey);
  } catch (error) {
    console.error("Gagal menghapus file kop dari storage:", storageKey, error);
  }
}

// ───────────── baca ─────────────

export async function listLetterheads(options: { includeInactive: boolean }): Promise<LetterheadView[]> {
  const rows = await findLibraryLetterheads(options.includeInactive);
  return rows.map(toLetterheadView);
}

/** Pilihan kop pada form BAST: library yang aktif. */
export function listSelectableLetterheads(): Promise<LetterheadView[]> {
  return listLetterheads({ includeInactive: false });
}

export async function getLetterheadView(id: string): Promise<LetterheadView> {
  return toLetterheadView(await getLetterheadOrThrow(id));
}

export async function loadLetterheadFile(id: string) {
  const letterhead = await getLetterheadOrThrow(id);

  const buffer = await storage.get(letterhead.storageKey);
  if (!buffer) {
    throw new AppError("File kop surat hilang dari penyimpanan.", "LETTERHEAD_FILE_MISSING");
  }
  return { buffer, mimeType: letterhead.mimeType, sha256: letterhead.sha256 };
}

// ───────────── tulis ─────────────

export async function uploadLetterhead(
  userId: string,
  file: File | null,
  input: LetterheadUploadInput,
): Promise<LetterheadView> {
  if (input.scope === "DOCUMENT_ONLY" && input.makeDefault) {
    throw new ValidationError("Kop sekali pakai tidak dapat menjadi default.", {
      makeDefault: ["Kop sekali pakai tidak dapat menjadi default."],
    });
  }

  const validated = await validateImageUpload(file, {
    maxBytes: LETTERHEAD_MAX_BYTES,
    fieldName: "file",
  });
  const image = await processImage(validated, { ...LETTERHEAD_IMAGE_LIMITS, fieldName: "file" });
  const sha256 = sha256Hex(image.buffer);

  const storageKey = buildStorageKey(LETTERHEAD_STORAGE_FOLDER, image.extension);
  await storage.put(storageKey, image.buffer);

  const isDefault = input.makeDefault && input.scope === "LIBRARY";

  try {
    const created = await prisma.$transaction(async (tx) => {
      if (isDefault) await clearDefaultExcept(null, tx);

      const row = await insertLetterhead(
        {
          name: input.name || ONE_OFF_LETTERHEAD_NAME,
          scope: input.scope,
          storageKey,
          mimeType: image.mimeType,
          fileSizeBytes: image.buffer.length,
          widthPx: image.widthPx,
          heightPx: image.heightPx,
          sha256,
          isDefault,
          createdById: userId,
        },
        tx,
      );

      await recordAudit(
        {
          userId,
          action: "letterhead.upload",
          entityType: ENTITY_TYPE,
          entityId: row.id,
          metadata: {
            name: row.name,
            scope: row.scope,
            widthPx: row.widthPx,
            heightPx: row.heightPx,
            sizeBytes: row.fileSizeBytes,
            isDefault,
          },
        },
        tx,
      );
      return row;
    });

    return toLetterheadView(created);
  } catch (error) {
    await removeStoredFile(storageKey); // jangan tinggalkan file yatim bila database gagal
    if (isUniqueViolation(error)) throw defaultConflictError();
    throw error;
  }
}

export async function updateLetterheadSettings(
  userId: string,
  id: string,
  input: LetterheadSettingsInput,
): Promise<LetterheadView> {
  const current = await getLetterheadOrThrow(id);

  const next = {
    name: input.name,
    widthMm: toMm(input.widthMm),
    alignment: input.alignment,
    marginTopMm: toMm(input.marginTopMm),
    gapBottomMm: toMm(input.gapBottomMm),
  };
  const before = {
    name: current.name,
    widthMm: current.widthMm.toFixed(2),
    alignment: current.alignment,
    marginTopMm: current.marginTopMm.toFixed(2),
    gapBottomMm: current.gapBottomMm.toFixed(2),
  };

  const changes = diffFields(before, next, SETTINGS_FIELDS);
  if (Object.keys(changes).length === 0) return toLetterheadView(current);

  const updated = await prisma.$transaction(async (tx) => {
    const row = await updateLetterhead(id, next, tx);
    await recordAudit(
      { userId, action: "letterhead.update", entityType: ENTITY_TYPE, entityId: id, metadata: { changes } },
      tx,
    );
    return row;
  });
  return toLetterheadView(updated);
}

export async function setLetterheadActive(userId: string, id: string, isActive: boolean): Promise<void> {
  const current = await getLetterheadOrThrow(id);
  if (current.isActive === isActive) return;

  // Kop default harus aktif, jadi menonaktifkannya otomatis melepas status default.
  const losesDefault = !isActive && current.isDefault;

  await prisma.$transaction(async (tx) => {
    await updateLetterhead(id, { isActive, ...(losesDefault ? { isDefault: false } : {}) }, tx);
    await recordAudit(
      {
        userId,
        action: isActive ? "letterhead.activate" : "letterhead.deactivate",
        entityType: ENTITY_TYPE,
        entityId: id,
        metadata: { name: current.name, lostDefault: losesDefault },
      },
      tx,
    );
  });
}

export async function setLetterheadDefault(
  userId: string,
  id: string,
  makeDefault: boolean,
): Promise<void> {
  const current = await getLetterheadOrThrow(id);

  if (makeDefault) {
    if (current.scope !== "LIBRARY") {
      throw new ValidationError("Hanya kop di library yang dapat menjadi default.");
    }
    if (!current.isActive) {
      throw new ValidationError("Kop nonaktif tidak dapat menjadi default.");
    }
  }
  if (current.isDefault === makeDefault) return;

  try {
    await prisma.$transaction(async (tx) => {
      if (makeDefault) await clearDefaultExcept(id, tx);
      await updateLetterhead(id, { isDefault: makeDefault }, tx);
      await recordAudit(
        {
          userId,
          action: makeDefault ? "letterhead.default.set" : "letterhead.default.unset",
          entityType: ENTITY_TYPE,
          entityId: id,
          metadata: { name: current.name },
        },
        tx,
      );
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw defaultConflictError(); // dua admin menetapkan default bersamaan
    throw error;
  }
}

export async function deleteLetterhead(userId: string, id: string): Promise<void> {
  const current = await getLetterheadOrThrow(id);

  const usage = current._count.basts;
  if (usage > 0) {
    throw new ConflictError(
      `Kop dipakai oleh ${usage} dokumen BAST dan tidak dapat dihapus. Nonaktifkan saja bila tidak ingin dipakai lagi.`,
    );
  }

  try {
    await prisma.$transaction(async (tx) => {
      await deleteLetterheadById(id, tx);
      await recordAudit(
        {
          userId,
          action: "letterhead.delete",
          entityType: ENTITY_TYPE,
          entityId: id,
          metadata: { name: current.name, scope: current.scope, wasDefault: current.isDefault },
        },
        tx,
      );
    });
  } catch (error) {
    // Foreign key adalah pagar terakhir: ada dokumen yang baru saja memakai kop ini.
    if (isForeignKeyViolation(error)) {
      throw new ConflictError("Kop baru saja dipakai sebuah dokumen dan tidak dapat dihapus.");
    }
    throw error;
  }

  await removeStoredFile(current.storageKey); // setelah baris database berhasil dihapus
}