import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { LetterheadUploadInput } from "@/features/letterheads/schemas/letterhead.schema";
import {
  deleteLetterhead,
  listLetterheads,
  listSelectableLetterheads,
  loadLetterheadFile,
  setLetterheadActive,
  setLetterheadDefault,
  updateLetterheadSettings,
  uploadLetterhead,
} from "@/features/letterheads/services/letterhead.service";
import { sha256Hex } from "@/lib/hash";
import { prisma } from "@/server/db";
import { AppError, ConflictError, ValidationError } from "@/server/errors";
import { storage } from "@/server/storage";
import { resetDocumentTables } from "./helpers/reset-db";

let userId: string;

const library = (name = "Kop A", makeDefault = false): LetterheadUploadInput => ({
  name,
  scope: "LIBRARY",
  makeDefault,
});

const oneOff: LetterheadUploadInput = { name: "", scope: "DOCUMENT_ONLY", makeDefault: false };

async function makeFile(width = 1200, height = 200, format: "png" | "jpeg" = "png") {
  const base = sharp({
    create: { width, height, channels: 3, background: { r: 250, g: 250, b: 250 } },
  });
  const buffer = await (format === "png" ? base.png() : base.jpeg()).toBuffer();
  return new File([new Uint8Array(buffer)], `kop.${format}`, { type: `image/${format}` });
}

const upload = async (input = library(), file?: File) =>
  uploadLetterhead(userId, file ?? (await makeFile()), input);

const loadRow = (id: string) => prisma.bastLetterhead.findUniqueOrThrow({ where: { id } });

beforeEach(async () => {
  vi.restoreAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});

  await resetDocumentTables(prisma);
  const user = await prisma.user.create({ data: { name: "Tester", email: "tester@test.local" } });
  userId = user.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("uploadLetterhead", () => {
  it("menyimpan file dan metadata, tanpa menjadikannya default", async () => {
    const view = await upload(library("Kop Utama"));
    const row = await loadRow(view.id);

    expect(row).toMatchObject({
      name: "Kop Utama",
      scope: "LIBRARY",
      isDefault: false,
      isActive: true,
      widthPx: 1200,
      heightPx: 200,
      mimeType: "image/png",
    });

    const stored = await storage.get(row.storageKey);
    expect(stored).not.toBeNull();
    expect(sha256Hex(stored!)).toBe(row.sha256);
    expect(stored!.length).toBe(row.fileSizeBytes);

    expect(
      await prisma.auditLog.count({ where: { action: "letterhead.upload", entityId: view.id } }),
    ).toBe(1);
  });

  it("memperkecil gambar yang terlalu lebar", async () => {
    const view = await upload(library(), await makeFile(3000, 500));
    expect(view.widthPx).toBe(2480);

    const stored = await storage.get((await loadRow(view.id)).storageKey);
    expect((await sharp(stored!).metadata()).width).toBe(2480);
  });

  it("menetapkan default saat diminta dan melepas default sebelumnya", async () => {
    const first = await upload(library("Kop 1", true));
    const second = await upload(library("Kop 2", true));

    expect((await loadRow(first.id)).isDefault).toBe(false);
    expect((await loadRow(second.id)).isDefault).toBe(true);
    expect(await prisma.bastLetterhead.count({ where: { isDefault: true } })).toBe(1);
  });

  it("kop sekali pakai tidak muncul di library dan memakai nama bawaan", async () => {
    const view = await upload(oneOff);

    expect(view.scope).toBe("DOCUMENT_ONLY");
    expect(view.name).toBe("Kop sekali pakai");
    expect(await listLetterheads({ includeInactive: true })).toHaveLength(0);
  });

  it("menolak kop sekali pakai sebagai default", async () => {
    await expect(
      uploadLetterhead(userId, await makeFile(), { ...oneOff, makeDefault: true }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("menolak file yang tidak valid tanpa meninggalkan baris database", async () => {
    const notImage = new File([new Uint8Array(Buffer.from("ini teks biasa"))], "kop.png", {
      type: "image/png",
    });
    const tooBig = new File([new Uint8Array(6 * 1024 * 1024)], "besar.png", { type: "image/png" });
    const tooSmall = await makeFile(100, 20);

    for (const file of [notImage, tooBig, tooSmall]) {
      await expect(uploadLetterhead(userId, file, library())).rejects.toBeInstanceOf(ValidationError);
    }
    await expect(uploadLetterhead(userId, null, library())).rejects.toBeInstanceOf(ValidationError);
    expect(await prisma.bastLetterhead.count()).toBe(0);
  });

  it("menghapus file bila penyimpanan ke database gagal", async () => {
    const putSpy = vi.spyOn(storage, "put");
    const file = await makeFile();
    await prisma.user.delete({ where: { id: userId } }); // foreign key createdById akan gagal

    await expect(uploadLetterhead(userId, file, library())).rejects.toThrow();

    const key = putSpy.mock.calls[0][0];
    expect(await storage.get(key)).toBeNull();
    userId = (await prisma.user.create({ data: { name: "Tester", email: "tester@test.local" } })).id;
  });
});

describe("daftar dan pilihan", () => {
  it("memisahkan semua kop library dari pilihan yang aktif", async () => {
    const active = await upload(library("Aktif"));
    const inactive = await upload(library("Nonaktif"));
    await setLetterheadActive(userId, inactive.id, false);

    const all = await listLetterheads({ includeInactive: true });
    expect(all.map((letterhead) => letterhead.name).sort()).toEqual(["Aktif", "Nonaktif"]);

    const selectable = await listSelectableLetterheads();
    expect(selectable.map((letterhead) => letterhead.id)).toEqual([active.id]);
  });
});

describe("setLetterheadDefault", () => {
  it("menggantikan default sebelumnya dan dapat melepas default", async () => {
    const first = await upload(library("Kop 1"));
    const second = await upload(library("Kop 2"));

    await setLetterheadDefault(userId, first.id, true);
    await setLetterheadDefault(userId, second.id, true);
    expect((await loadRow(first.id)).isDefault).toBe(false);
    expect((await loadRow(second.id)).isDefault).toBe(true);

    await setLetterheadDefault(userId, second.id, false);
    expect(await prisma.bastLetterhead.count({ where: { isDefault: true } })).toBe(0);
  });

  it("menolak kop nonaktif dan kop sekali pakai", async () => {
    const inactive = await upload(library("Mati"));
    await setLetterheadActive(userId, inactive.id, false);
    const single = await upload(oneOff);

    await expect(setLetterheadDefault(userId, inactive.id, true)).rejects.toBeInstanceOf(ValidationError);
    await expect(setLetterheadDefault(userId, single.id, true)).rejects.toBeInstanceOf(ValidationError);
  });

  it("dua penetapan default bersamaan menyisakan tepat satu default", async () => {
    const a = await upload(library("A"));
    const b = await upload(library("B"));

    const settled = await Promise.allSettled([
      setLetterheadDefault(userId, a.id, true),
      setLetterheadDefault(userId, b.id, true),
    ]);

    for (const result of settled) {
      if (result.status === "rejected") expect(result.reason).toBeInstanceOf(ConflictError);
    }
    expect(await prisma.bastLetterhead.count({ where: { isDefault: true } })).toBe(1);
  });
});

describe("setLetterheadActive", () => {
  it("menonaktifkan kop default melepas status defaultnya", async () => {
    const view = await upload(library("Utama", true));

    await setLetterheadActive(userId, view.id, false);

    expect(await loadRow(view.id)).toMatchObject({ isActive: false, isDefault: false });
    await setLetterheadActive(userId, view.id, true);
    expect((await loadRow(view.id)).isDefault).toBe(false); // tidak kembali default otomatis
  });
});

describe("updateLetterheadSettings", () => {
  const settings = {
    name: "Kop Baru",
    widthMm: "150",
    alignment: "LEFT",
    marginTopMm: "12.5",
    gapBottomMm: "6",
  } as const;

  it("menyimpan perubahan dan mencatat nilai lama dan baru di audit", async () => {
    const view = await upload(library("Kop Lama"));

    const updated = await updateLetterheadSettings(userId, view.id, settings);
    expect(updated).toMatchObject({
      name: "Kop Baru",
      widthMm: "150",
      alignment: "LEFT",
      marginTopMm: "12.5",
      gapBottomMm: "6",
    });

    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "letterhead.update" } });
    expect(audit.metadata).toMatchObject({ changes: { name: { from: "Kop Lama", to: "Kop Baru" } } });
  });

  it("tidak mencatat audit bila tidak ada yang berubah", async () => {
    const view = await upload(library("Kop Lama"));
    await updateLetterheadSettings(userId, view.id, settings);
    await updateLetterheadSettings(userId, view.id, settings);

    expect(await prisma.auditLog.count({ where: { action: "letterhead.update" } })).toBe(1);
  });
});

describe("deleteLetterhead", () => {
  it("menghapus kop yang belum dipakai beserta filenya", async () => {
    const view = await upload();
    const key = (await loadRow(view.id)).storageKey;

    await deleteLetterhead(userId, view.id);

    expect(await prisma.bastLetterhead.count()).toBe(0);
    expect(await storage.get(key)).toBeNull();
    expect(await prisma.auditLog.count({ where: { action: "letterhead.delete" } })).toBe(1);
  });

  it("menolak menghapus kop yang dipakai dokumen BAST dan menjaga filenya", async () => {
    const view = await upload();
    const key = (await loadRow(view.id)).storageKey;
    await prisma.bastDocument.create({
      data: {
        type: "GOODS",
        documentDate: new Date("2026-11-30T00:00:00Z"),
        handoverSnapshot: {},
        handoverName: "Pihak A",
        receiverSnapshot: {},
        receiverName: "Pihak B",
        createdById: userId,
        letterheadId: view.id,
      },
    });

    await expect(deleteLetterhead(userId, view.id)).rejects.toBeInstanceOf(ConflictError);
    expect(await prisma.bastLetterhead.count()).toBe(1);
    expect(await storage.get(key)).not.toBeNull();
  });
});

describe("loadLetterheadFile", () => {
  it("mengembalikan isi file dan tipenya", async () => {
    const view = await upload();
    const file = await loadLetterheadFile(view.id);

    expect(file.mimeType).toBe("image/png");
    expect(sha256Hex(file.buffer)).toBe(file.sha256);
  });

  it("melaporkan file yang hilang dari storage", async () => {
    const view = await upload();
    await storage.delete((await loadRow(view.id)).storageKey);

    await expect(loadLetterheadFile(view.id)).rejects.toBeInstanceOf(AppError);
  });
});