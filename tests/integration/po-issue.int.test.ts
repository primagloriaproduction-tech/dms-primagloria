import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { toCompanySnapshot } from "@/features/company/company-snapshot";
import {
  createPoDraft,
  deletePoDraft,
  updatePoDraft,
} from "@/features/purchase-order/services/po-draft.service";
import { issuePo, retryIssuePo } from "@/features/purchase-order/services/po-issue.service";
import { getPoPdf } from "@/features/purchase-order/services/po-pdf.service";
import type { PoDraftInput } from "@/features/purchase-order/schemas/po-draft.schema";
import { sha256Hex } from "@/lib/hash";
import { prisma } from "@/server/db";
import { AppError, ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import { storage } from "@/server/storage";
import { makeInput, seedCompany, seedNumbering, seedParty } from "./helpers/po-fixtures";
import { resetDocumentTables } from "./helpers/reset-db";

let userId: string;

const createDraft = (overrides: Partial<PoDraftInput> = {}) =>
  createPoDraft(userId, makeInput(overrides));

const loadPo = (id: string) =>
  prisma.purchaseOrder.findUniqueOrThrow({ where: { id }, include: { files: true } });

beforeEach(async () => {
  vi.restoreAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {}); // log kegagalan yang disengaja tidak perlu tampil

  await resetDocumentTables(prisma);
  const user = await prisma.user.create({ data: { name: "Tester", email: "tester@test.local" } });
  userId = user.id;
  await seedCompany();
  await seedNumbering();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("issuePo: jalur sukses", () => {
  it("menerbitkan draft: nomor, snapshot, PDF arsip, dan audit", async () => {
    const { id, version } = await createDraft();

    const result = await issuePo(userId, id, version);
    expect(result.documentNumber).toBe("PO/PG/2026/0001");

    const po = await loadPo(id);
    expect(po).toMatchObject({
      status: "ISSUED",
      documentNumber: "PO/PG/2026/0001",
      issuedById: userId,
    });
    expect(po.issuedAt).not.toBeNull();
    expect(po.companySnapshot).toMatchObject({ companyName: "PT Prima Gloria" });
    expect(po.partySnapshot).toMatchObject({ name: "PT Vendor Satu" });
    expect(po.grandTotal.toFixed(2)).toBe("1998000.00");

    expect(po.files).toHaveLength(1);
    const [file] = po.files;
    const bytes = await storage.get(file.storageKey);
    expect(bytes?.subarray(0, 5).toString()).toBe("%PDF-");
    expect(sha256Hex(bytes!)).toBe(file.sha256);
    expect(file.sizeBytes).toBe(bytes!.length);

    expect(await prisma.auditLog.count({ where: { action: "po.issue", entityId: id } })).toBe(1);
  }, 60_000);

  it("memberi nomor berurutan pada dokumen berikutnya", async () => {
    const first = await createDraft();
    const second = await createDraft();

    expect((await issuePo(userId, first.id, first.version)).documentNumber).toBe("PO/PG/2026/0001");
    expect((await issuePo(userId, second.id, second.version)).documentNumber).toBe("PO/PG/2026/0002");
  }, 60_000);

  it("memakai nomor manual apa adanya tanpa memakai urutan otomatis", async () => {
    const { id, version } = await createDraft({
      numberingMethod: "MANUAL",
      documentNumber: "PO/MANUAL/77",
    });

    expect((await issuePo(userId, id, version)).documentNumber).toBe("PO/MANUAL/77");
    expect(await prisma.documentSequence.count()).toBe(0);
  }, 60_000);

  it("memperbarui snapshot vendor dari master saat terbit", async () => {
    const master = await seedParty({ roles: ["VENDOR"] });
    const { id, version } = await createDraft({ party: { source: "MASTER", partyId: master.id } });

    await prisma.party.update({
      where: { id: master.id },
      data: { name: "PT Master Baru", address: "Jl. Baru 99" },
    });
    await issuePo(userId, id, version);

    const po = await loadPo(id);
    expect(po.partySnapshot).toMatchObject({ name: "PT Master Baru", address: "Jl. Baru 99" });
    expect(po.partyName).toBe("PT Master Baru");
  }, 60_000);
});

describe("issuePo: konkurensi", () => {
  it("dua penerbitan bersamaan pada draft yang sama: satu berhasil, satu ConflictError, nomor tidak boros", async () => {
    const { id, version } = await createDraft();

    const settled = await Promise.allSettled([
      issuePo(userId, id, version),
      issuePo(userId, id, version),
    ]);

    expect(settled.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = settled.find((result) => result.status === "rejected") as PromiseRejectedResult;
    expect(rejected.reason).toBeInstanceOf(ConflictError);

    expect(await prisma.documentFile.count()).toBe(1);
    expect((await prisma.documentSequence.findFirstOrThrow()).lastValue).toBe(1);
  }, 60_000);

  it("lima draft diterbitkan paralel menghasilkan nomor unik tanpa celah", async () => {
    const drafts = await Promise.all(Array.from({ length: 5 }, () => createDraft()));

    const results = await Promise.all(drafts.map((draft) => issuePo(userId, draft.id, draft.version)));

    expect(results.map((result) => result.documentNumber).sort()).toEqual([
      "PO/PG/2026/0001",
      "PO/PG/2026/0002",
      "PO/PG/2026/0003",
      "PO/PG/2026/0004",
      "PO/PG/2026/0005",
    ]);
  }, 120_000);
});

describe("issuePo: penolakan", () => {
  it("menolak versi yang tidak cocok", async () => {
    const { id, version } = await createDraft();
    await expect(issuePo(userId, id, version + 5)).rejects.toBeInstanceOf(ConflictError);
  });

  it("menolak jika profil perusahaan masih placeholder, tanpa memakai nomor", async () => {
    await prisma.companyProfile.update({
      where: { id: "singleton" },
      data: { address: "PENDING - lengkapi di Pengaturan Perusahaan" },
    });
    const { id, version } = await createDraft();

    await expect(issuePo(userId, id, version)).rejects.toBeInstanceOf(ValidationError);
    expect((await loadPo(id)).status).toBe("DRAFT");
    expect(await prisma.documentSequence.count()).toBe(0);
  });

  it("menolak vendor master yang sudah nonaktif, tanpa memakai nomor", async () => {
    const master = await seedParty({ roles: ["VENDOR"] });
    const { id, version } = await createDraft({ party: { source: "MASTER", partyId: master.id } });
    await prisma.party.update({ where: { id: master.id }, data: { isActive: false } });

    await expect(issuePo(userId, id, version)).rejects.toBeInstanceOf(ValidationError);
    expect((await loadPo(id)).status).toBe("DRAFT");
    expect(await prisma.documentSequence.count()).toBe(0);
  });

  it("dokumen terbit tidak dapat diubah atau dihapus", async () => {
    const { id, version } = await createDraft();
    await issuePo(userId, id, version);

    await expect(updatePoDraft(userId, id, version, makeInput())).rejects.toBeInstanceOf(ConflictError);
    await expect(deletePoDraft(userId, id)).rejects.toBeInstanceOf(ConflictError);
  }, 60_000);
});

describe("issuePo: kegagalan", () => {
  it("kegagalan storage mengembalikan ke draft, nomor tetap melekat, dan retry memakai nomor sama", async () => {
    const { id, version } = await createDraft();
    vi.spyOn(storage, "put").mockRejectedValueOnce(new Error("disk penuh"));

    await expect(issuePo(userId, id, version)).rejects.toBeInstanceOf(AppError);

    const failed = await loadPo(id);
    expect(failed.status).toBe("DRAFT");
    expect(failed.documentNumber).toBe("PO/PG/2026/0001");
    expect(failed.files).toHaveLength(0);
    expect(await prisma.auditLog.count({ where: { action: "po.issue.failed", entityId: id } })).toBe(1);

    const retried = await issuePo(userId, id, failed.version);
    expect(retried.documentNumber).toBe("PO/PG/2026/0001");
    expect((await prisma.documentSequence.findFirstOrThrow()).lastValue).toBe(1);
  }, 60_000);

  it("kegagalan saat mencatat arsip menghapus file yatim dan mengembalikan ke draft", async () => {
    const { id, version } = await createDraft();
    // Baris yang sudah ada membuat insert DocumentFile pada langkah 3 melanggar unique constraint.
    await prisma.documentFile.create({
      data: {
        purchaseOrderId: id,
        storageKey: `documents/purchase-orders/${randomUUID()}.pdf`,
        sizeBytes: 1,
        sha256: "x",
      },
    });
    const putSpy = vi.spyOn(storage, "put");

    await expect(issuePo(userId, id, version)).rejects.toBeInstanceOf(AppError);

    const orphanKey = putSpy.mock.calls[0][0];
    expect(await storage.get(orphanKey)).toBeNull();
    expect((await loadPo(id)).status).toBe("DRAFT");
    expect(await prisma.documentFile.count()).toBe(1);
  }, 60_000);
});

describe("retryIssuePo", () => {
  async function createStuckIssuing(minutesAgo: number) {
    const { id } = await createDraft();
    const company = toCompanySnapshot(
      await prisma.companyProfile.findUniqueOrThrow({ where: { id: "singleton" } }),
    );
    await prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: "ISSUING",
        documentNumber: "PO/PG/2026/0042",
        issuingStartedAt: new Date(Date.now() - minutesAgo * 60_000),
        companySnapshot: company,
      },
    });
    return id;
  }

  it("menerbitkan ulang dokumen yang macet dengan nomor yang sama", async () => {
    const id = await createStuckIssuing(10);

    const result = await retryIssuePo(userId, id);

    expect(result.documentNumber).toBe("PO/PG/2026/0042");
    const po = await loadPo(id);
    expect(po.status).toBe("ISSUED");
    expect(po.files).toHaveLength(1);
  }, 60_000);

  it("menolak jika penerbitan belum cukup lama berjalan", async () => {
    const id = await createStuckIssuing(1);
    await expect(retryIssuePo(userId, id)).rejects.toBeInstanceOf(ConflictError);
  });

  it("menolak untuk dokumen yang tidak sedang diterbitkan", async () => {
    const { id } = await createDraft();
    await expect(retryIssuePo(userId, id)).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("getPoPdf", () => {
  it("menyajikan PDF arsip dengan hash yang cocok dan mencatat audit unduhan", async () => {
    const { id, version } = await createDraft();
    await issuePo(userId, id, version);

    const pdf = await getPoPdf(id, { userId, disposition: "attachment" });
    const file = await prisma.documentFile.findFirstOrThrow({ where: { purchaseOrderId: id } });

    expect(sha256Hex(pdf.buffer)).toBe(file.sha256);
    expect(pdf.fileName).toBe("PO-PG-2026-0001.pdf");

    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "po.pdf.download" } });
    expect(audit.metadata).toMatchObject({ disposition: "attachment" });
  }, 60_000);

  it("mendeteksi arsip yang rusak", async () => {
    const { id, version } = await createDraft();
    await issuePo(userId, id, version);
    const file = await prisma.documentFile.findFirstOrThrow({ where: { purchaseOrderId: id } });

    await storage.delete(file.storageKey);
    await storage.put(file.storageKey, Buffer.from("rusak"));

    await expect(getPoPdf(id, { userId, disposition: "inline" })).rejects.toMatchObject({
      code: "ARCHIVE_CORRUPT",
    });
  }, 60_000);

  it("merender preview draft dan menolak dokumen yang sedang diterbitkan", async () => {
    const { id } = await createDraft();
    const preview = await getPoPdf(id, { userId, disposition: "inline" });
    expect(preview.buffer.subarray(0, 5).toString()).toBe("%PDF-");

    await prisma.purchaseOrder.update({
      where: { id },
      data: { status: "ISSUING", documentNumber: "PO/PG/2026/0099" },
    });
    await expect(getPoPdf(id, { userId, disposition: "inline" })).rejects.toBeInstanceOf(NotFoundError);
  }, 60_000);
});