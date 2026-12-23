import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { toBastFormValues } from "@/features/bast/bast.mapper";
import type { BastDraftInput } from "@/features/bast/schemas/bast-draft.schema";
import {
  createBastDraft,
  deleteBastDraft,
  updateBastDraft,
} from "@/features/bast/services/bast-draft.service";
import { searchParties } from "@/features/parties/services/party.service";
import { prisma } from "@/server/db";
import { ConflictError, ValidationError } from "@/server/errors";
import { emptyReferenceFields, goodsItem, makeBastInput, serviceItem, workItem } from "../helpers/bast-input";
import { seedLetterhead } from "./helpers/bast-fixtures";
import { seedCompany, seedParty } from "./helpers/po-fixtures";
import { resetDocumentTables } from "./helpers/reset-db";

let userId: string;

const createDraft = (overrides: Partial<BastDraftInput> = {}) =>
  createBastDraft(userId, makeBastInput(overrides));

const loadBast = (id: string) =>
  prisma.bastDocument.findUniqueOrThrow({
    where: { id },
    include: { items: { orderBy: { lineNo: "asc" } } },
  });

beforeEach(async () => {
  vi.restoreAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});

  await resetDocumentTables(prisma);
  const user = await prisma.user.create({ data: { name: "Tester", email: "tester@test.local" } });
  userId = user.id;
  await seedCompany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("createBastDraft", () => {
  it("membuat draft BAST barang dengan perusahaan sebagai penyerah", async () => {
    const { id, version } = await createDraft();
    const bast = await loadBast(id);

    expect(version).toBe(1);
    expect(bast).toMatchObject({
      type: "GOODS",
      status: "DRAFT",
      numberingMethod: "AUTO",
      documentNumber: null,
      companySide: "HANDOVER",
      handoverPartyId: null,
      handoverName: "PT Prima Gloria",
      receiverName: "PT Penerima",
      location: "Semarang",
      typeDetails: null,
      referenceFields: null,
      letterheadId: null,
    });
    expect(bast.documentDate.toISOString()).toBe("2026-11-30T00:00:00.000Z");
    expect(bast.handoverSnapshot).toMatchObject({ address: "Jl. Contoh No. 1, Semarang" });
    expect(bast.items).toHaveLength(1);
    expect(bast.items[0]).toMatchObject({ lineNo: 1, unit: "unit", attributes: { condition: "Baik" } });
    expect(bast.items[0].quantity?.toFixed()).toBe("2");

    expect(await prisma.auditLog.count({ where: { action: "bast.create", entityId: id } })).toBe(1);
  });

  it("nilai form hasil baca ulang sama dengan yang disimpan (BAST barang)", async () => {
    const { id, version } = await createDraft();
    expect(toBastFormValues(await loadBast(id))).toEqual({ values: makeBastInput(), version });
  });

  it("menyimpan dan membaca ulang BAST pekerjaan beserta field referensi", async () => {
    const input = makeBastInput({
      type: "WORK",
      items: [{ ...workItem }],
      referenceFields: { ...emptyReferenceFields, customerId: "C-001", billingStartDate: "2026-12-01" },
    });

    const { id, version } = await createBastDraft(userId, input);
    const bast = await loadBast(id);

    expect(bast.items[0].quantity).toBeNull();
    expect(bast.items[0].attributes).toMatchObject({ completionDate: "2026-11-25", workLocation: "Gedung A" });
    expect(bast.referenceFields).toEqual({ customerId: "C-001", billingStartDate: "2026-12-01" });
    expect(toBastFormValues(bast)).toEqual({ values: input, version });
  });

  it("menyimpan dan membaca ulang BAST jasa beserta periode layanan", async () => {
    const input = makeBastInput({
      type: "SERVICES",
      items: [{ ...serviceItem }],
      serviceDetails: {
        periodStart: "2026-12-01",
        periodEnd: "2027-11-30",
        contractInfo: "Kontrak 123",
        additionalInfo: "",
      },
    });

    const { id, version } = await createBastDraft(userId, input);
    const bast = await loadBast(id);

    expect(bast.typeDetails).toMatchObject({ periodStart: "2026-12-01", contractInfo: "Kontrak 123" });
    expect(toBastFormValues(bast)).toEqual({ values: input, version });
  });

  it("memakai pihak dari master tanpa membedakan role, dan snapshot tidak ikut berubah", async () => {
    const master = await seedParty({ name: "PT Master", roles: ["VENDOR"] });
    const { id } = await createDraft({ receiver: { source: "MASTER", partyId: master.id } });

    await prisma.party.update({ where: { id: master.id }, data: { name: "PT Master Berubah" } });

    const bast = await loadBast(id);
    expect(bast).toMatchObject({ receiverPartyId: master.id, receiverName: "PT Master" });
    expect(bast.receiverSnapshot).toMatchObject({ name: "PT Master", address: "Jl. Master 1" });
  });

  it("menolak pihak master yang nonaktif atau tidak ada", async () => {
    const inactive = await seedParty({ isActive: false, roles: ["CUSTOMER"] });

    for (const partyId of [inactive.id, "tidak-ada"]) {
      await expect(
        createDraft({ receiver: { source: "MASTER", partyId } }),
      ).rejects.toBeInstanceOf(ValidationError);
    }
    expect(await prisma.bastDocument.count()).toBe(0);
  });

  it("menyimpan pihak baru ke master dengan role yang dipilih", async () => {
    const { id } = await createDraft({
      receiver: {
        source: "NEW",
        name: "PT Pemasok Baru",
        address: "",
        phone: "",
        email: "",
        taxNumber: "",
        contactName: "",
        saveToMaster: true,
        role: "VENDOR",
      },
    });

    const bast = await loadBast(id);
    const party = await prisma.party.findUniqueOrThrow({
      where: { id: bast.receiverPartyId! },
      include: { roles: true },
    });

    expect(party.roles.map(({ role }) => role)).toEqual(["VENDOR"]);
    expect(await prisma.auditLog.count({ where: { action: "party.create", entityId: party.id } })).toBe(1);
  });

  it("menolak perusahaan di kedua sisi tanpa menyimpan apa pun", async () => {
    await expect(
      createDraft({ receiver: { source: "COMPANY" } }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await prisma.bastDocument.count()).toBe(0);
  });

  it("menjaga nomor manual tetap unik", async () => {
    const manual = { numberingMethod: "MANUAL", documentNumber: "BAST/MANUAL/1" } as const;

    await createDraft(manual);
    await expect(createDraft(manual)).rejects.toBeInstanceOf(ValidationError);
    expect(await prisma.bastDocument.count()).toBe(1);
  });
});

describe("kop surat pada draft", () => {
  it("menerima kop library aktif dan kop sekali pakai, menolak yang nonaktif atau tidak ada", async () => {
    const active = await seedLetterhead(userId);
    const oneOff = await seedLetterhead(userId, { scope: "DOCUMENT_ONLY" });
    const inactive = await seedLetterhead(userId, { isActive: false });

    expect((await loadBast((await createDraft({ letterheadId: active.id })).id)).letterheadId).toBe(active.id);
    expect((await loadBast((await createDraft({ letterheadId: oneOff.id })).id)).letterheadId).toBe(oneOff.id);

    for (const letterheadId of [inactive.id, "tidak-ada"]) {
      await expect(createDraft({ letterheadId })).rejects.toBeInstanceOf(ValidationError);
    }
  });

  it("draft boleh mempertahankan kop yang kemudian dinonaktifkan", async () => {
    const letterhead = await seedLetterhead(userId);
    const input = makeBastInput({ letterheadId: letterhead.id });
    const { id } = await createBastDraft(userId, input);

    await prisma.bastLetterhead.update({ where: { id: letterhead.id }, data: { isActive: false } });

    await expect(updateBastDraft(userId, id, 1, input)).resolves.toEqual({ version: 2 });
  });
});

describe("updateBastDraft", () => {
  it("mengubah header, mengganti item dan jenis, serta menaikkan versi", async () => {
    const { id } = await createDraft();

    await updateBastDraft(
      userId,
      id,
      1,
      makeBastInput({
        type: "SERVICES",
        location: "Jakarta",
        items: [{ ...serviceItem }, { ...serviceItem, name: "Layanan kedua" }],
        serviceDetails: { periodStart: "2026-12-01", periodEnd: "", contractInfo: "", additionalInfo: "" },
      }),
    );

    const bast = await loadBast(id);
    expect(bast).toMatchObject({ type: "SERVICES", location: "Jakarta", version: 2 });
    expect(bast.items.map((item) => item.name)).toEqual(["Layanan internet 100 Mbps", "Layanan kedua"]);
    expect(bast.items.every((item) => item.quantity === null)).toBe(true);

    const audit = await prisma.auditLog.findFirst({ where: { action: "bast.update", entityId: id } });
    expect(audit?.metadata).toMatchObject({ changes: { type: { from: "GOODS", to: "SERVICES" } } });
  });

  it("mengosongkan detail jasa dan referensi saat tidak lagi relevan", async () => {
    const withExtras = makeBastInput({
      type: "SERVICES",
      items: [{ ...serviceItem }],
      referenceFields: { ...emptyReferenceFields, customerId: "C-1" },
      serviceDetails: { periodStart: "2026-12-01", periodEnd: "", contractInfo: "", additionalInfo: "" },
    });
    const { id } = await createBastDraft(userId, withExtras);

    await updateBastDraft(userId, id, 1, makeBastInput({ items: [{ ...goodsItem }] }));

    const bast = await loadBast(id);
    expect(bast.typeDetails).toBeNull();
    expect(bast.referenceFields).toBeNull();
  });

  it("menolak versi usang dan dokumen yang bukan draft", async () => {
    const { id } = await createDraft();
    await updateBastDraft(userId, id, 1, makeBastInput({ location: "A" }));

    await expect(updateBastDraft(userId, id, 1, makeBastInput({ location: "B" }))).rejects.toBeInstanceOf(
      ConflictError,
    );

    await prisma.bastDocument.update({ where: { id }, data: { status: "ISSUED", documentNumber: "BAST/X/1" } });
    await expect(updateBastDraft(userId, id, 2, makeBastInput())).rejects.toBeInstanceOf(ConflictError);
  });

  it("draft otomatis yang sudah bernomor tidak bisa berpindah ke manual", async () => {
    const { id } = await createDraft();
    await prisma.bastDocument.update({ where: { id }, data: { documentNumber: "BAST/ALLOC/1" } });

    await expect(
      updateBastDraft(userId, id, 1, makeBastInput({ numberingMethod: "MANUAL", documentNumber: "BAST/NEW/1" })),
    ).rejects.toBeInstanceOf(ValidationError);

    await updateBastDraft(userId, id, 1, makeBastInput({ location: "Tetap" }));
    expect((await loadBast(id)).documentNumber).toBe("BAST/ALLOC/1");
  });
});

describe("deleteBastDraft", () => {
  it("menghapus draft beserta itemnya dan mencatat audit", async () => {
    const { id } = await createDraft();

    await deleteBastDraft(userId, id);

    expect(await prisma.bastDocument.count()).toBe(0);
    expect(await prisma.bastItem.count()).toBe(0);
    expect(await prisma.auditLog.count({ where: { action: "bast.delete", entityId: id } })).toBe(1);
  });

  it("menolak menghapus dokumen yang bukan draft", async () => {
    const { id } = await createDraft();
    await prisma.bastDocument.update({ where: { id }, data: { status: "ISSUED", documentNumber: "BAST/X/2" } });

    await expect(deleteBastDraft(userId, id)).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("searchParties", () => {
  it("mengembalikan semua pihak aktif tanpa membedakan role", async () => {
    await seedParty({ name: "PT Alpha Vendor", roles: ["VENDOR"] });
    await seedParty({ name: "PT Alpha Customer", roles: ["CUSTOMER"] });
    await seedParty({ name: "PT Alpha Mati", isActive: false, roles: ["VENDOR"] });

    const result = await searchParties("alpha");
    expect(result.map((party) => party.name)).toEqual(["PT Alpha Customer", "PT Alpha Vendor"]);
  });
});