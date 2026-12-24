import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildEmptyBastForm } from "@/features/bast/bast.mapper";
import type { BastDraftInput } from "@/features/bast/schemas/bast-draft.schema";
import { createBastDraft } from "@/features/bast/services/bast-draft.service";
import { issueBast } from "@/features/bast/services/bast-issue.service";
import { getBastPdf } from "@/features/bast/services/bast-pdf.service";
import { sha256Hex } from "@/lib/hash";
import { prisma } from "@/server/db";
import { AppError, ValidationError } from "@/server/errors";
import { buildStorageKey, storage } from "@/server/storage";
import { seedCompany, seedNumbering } from "./helpers/po-fixtures";
import { resetDocumentTables } from "./helpers/reset-db";

let userId: string;
let letterheadId: string;

async function seedLetterhead() {
  const image = await sharp({
    create: { width: 1200, height: 200, channels: 3, background: "#336699" },
  })
    .png()
    .toBuffer();
  const storageKey = buildStorageKey("letterheads", "png");
  await storage.put(storageKey, image);

  const row = await prisma.bastLetterhead.create({
    data: {
      name: "Kop Uji",
      storageKey,
      mimeType: "image/png",
      fileSizeBytes: image.length,
      widthPx: 1200,
      heightPx: 200,
      sha256: sha256Hex(image),
      createdById: userId,
    },
  });
  return row.id;
}

function createDraft(overrides: Partial<BastDraftInput> = {}) {
  const base = buildEmptyBastForm({
    today: "2026-12-24",
    defaultLetterheadId: letterheadId,
    statementDefaults: { GOODS: "Barang diserahkan.", WORK: "", SERVICES: "" },
    companySigner: { name: "Admin", title: "Manajer" },
    notesDefault: "",
  });

  return createBastDraft(userId, {
    ...base,
    location: "Semarang",
    receiver: {
      source: "NEW",
      name: "PT Penerima",
      address: "",
      phone: "",
      email: "",
      taxNumber: "",
      contactName: "",
      saveToMaster: false,
      role: "CUSTOMER",
    },
    items: [{ ...base.items[0], name: "Router", unit: "unit" }],
    ...overrides,
  });
}

const loadBast = (id: string) =>
  prisma.bastDocument.findUniqueOrThrow({ where: { id }, include: { files: true } });

beforeEach(async () => {
  vi.restoreAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});

  await resetDocumentTables(prisma);
  const user = await prisma.user.create({ data: { name: "Tester", email: "tester@test.local" } });
  userId = user.id;
  await seedCompany();
  await seedNumbering("BAST");
  letterheadId = await seedLetterhead();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("issueBast", () => {
  it("menerbitkan draft: snapshot, arsip PDF, dan audit unduhan", async () => {
    const { id, version } = await createDraft();

    const { documentNumber } = await issueBast(userId, id, version);

    const bast = await loadBast(id);
    expect(bast).toMatchObject({ status: "ISSUED", documentNumber });
    expect(bast.letterheadSnapshot).toMatchObject({ widthPx: 1200 });
    expect(bast.files).toHaveLength(1);

    const pdf = await getBastPdf(id, { userId, disposition: "attachment" });
    expect(sha256Hex(pdf.buffer)).toBe(bast.files[0].sha256);
    expect(await prisma.auditLog.count({ where: { action: "bast.pdf.download" } })).toBe(1);
  }, 60_000);

  it("menolak draft tanpa lokasi, tanpa memakai nomor", async () => {
    const { id, version } = await createDraft({ location: "" });

    await expect(issueBast(userId, id, version)).rejects.toBeInstanceOf(ValidationError);
    expect((await loadBast(id)).status).toBe("DRAFT");
    expect(await prisma.documentSequence.count()).toBe(0);
  });

  it("kegagalan storage mengembalikan ke draft dan percobaan ulang memakai nomor sama", async () => {
    const { id, version } = await createDraft();
    vi.spyOn(storage, "put").mockRejectedValueOnce(new Error("disk penuh"));

    await expect(issueBast(userId, id, version)).rejects.toBeInstanceOf(AppError);
    const failed = await loadBast(id);
    expect(failed.status).toBe("DRAFT");

    const retried = await issueBast(userId, id, failed.version);
    expect(retried.documentNumber).toBe(failed.documentNumber);
  }, 60_000);
});