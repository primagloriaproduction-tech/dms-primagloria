import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import { diffFields } from "@/lib/diff";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import { DOCUMENT_TYPES, type DocumentTypeValue } from "../numbering.constants";
import {
  findAllNumberingConfigs,
  findNumberingConfig,
  saveNumberingConfig,
} from "../repositories/numbering.repository";
import type { NumberingConfigInput } from "../schemas/numbering.schema";

const TRACKED_FIELDS = ["prefix", "formatTemplate", "padding", "resetPolicy"] as const;

const NOT_SEEDED_MESSAGE = "Konfigurasi penomoran belum diinisialisasi. Jalankan: npm run db:seed";

/** Selalu mengembalikan konfigurasi dengan urutan PO lalu BAST. */
export async function listNumberingConfigs() {
  const rows = await findAllNumberingConfigs();

  return DOCUMENT_TYPES.map((type) => {
    const config = rows.find((row) => row.documentType === type);
    if (!config) throw new NotFoundError(NOT_SEEDED_MESSAGE);
    return config;
  });
}

export async function updateNumberingConfig(
  userId: string,
  documentType: DocumentTypeValue,
  input: NumberingConfigInput,
) {
  const current = await findNumberingConfig(documentType);
  if (!current) throw new NotFoundError(NOT_SEEDED_MESSAGE);

  const changes = diffFields(current, input, TRACKED_FIELDS);
  if (Object.keys(changes).length === 0) return;

  await prisma.$transaction(async (tx) => {
    await saveNumberingConfig(documentType, input, tx);
    await recordAudit(
      {
        userId,
        action: "numbering.update",
        entityType: "NumberingConfig",
        entityId: current.id,
        metadata: { documentType, changes },
      },
      tx,
    );
  });
}