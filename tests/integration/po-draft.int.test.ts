import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { searchVendors } from "@/features/parties/services/party.service";
import type { PoDraftInput } from "@/features/purchase-order/schemas/po-draft.schema";
import {
  createPoDraft,
  deletePoDraft,
  updatePoDraft,
} from "@/features/purchase-order/services/po-draft.service";
import { prisma } from "@/server/db";
import { ConflictError, ValidationError } from "@/server/errors";
import { resetDocumentTables } from "./helpers/reset-db";

let userId: string;

const baseItem = {
  name: "Laptop",
  description: "",
  quantity: "2",
  unit: "unit",
  unitPrice: "1000000",
  discountType: "PERCENT",
  discountValue: "10",
  taxRate: "11",
} as const;

function makeInput(overrides: Partial<PoDraftInput> = {}): PoDraftInput {
  return {
    type: "GOODS",
    numberingMethod: "AUTO",
    documentNumber: "",
    documentDate: "2026-11-26",
    reference: "",
    deliveryDate: "",
    terms: "",
    notes: "",
    party: {
      source: "NEW",
      name: "PT Vendor Satu",
      address: "",
      phone: "",
      email: "",
      taxNumber: "",
      contactName: "",
      saveToMaster: false,
    },
    items: [{ ...baseItem }],
    ...overrides,
  };
}

async function seedParty(options: {
  name?: string;
  isActive?: boolean;
  roles: ("VENDOR" | "CUSTOMER")[];
}) {
  return prisma.party.create({
    data: {
      name: options.name ?? "PT Master",
      address: "Jl. Master 1",
      isActive: options.isActive ?? true,
      roles: { create: options.roles.map((role) => ({ role })) },
    },
  });
}

const loadPo = (id: string) =>
  prisma.purchaseOrder.findUniqueOrThrow({
    where: { id },
    include: { items: { orderBy: { lineNo: "asc" } } },
  });

beforeEach(async () => {
  await resetDocumentTables(prisma);
  const user = await prisma.user.create({ data: { name: "Tester", email: "tester@test.local" } });
  userId = user.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("createPoDraft", () => {
  it("membuat draft dengan total yang dihitung backend", async () => {
    const { id } = await createPoDraft(userId, makeInput());
    const po = await loadPo(id);

    expect(po).toMatchObject({
      status: "DRAFT",
      numberingMethod: "AUTO",
      documentNumber: null,
      version: 1,
      partyId: null,
      partyName: "PT Vendor Satu",
      currency: "IDR",
    });
    expect(po.grandTotal.toFixed(2)).toBe("1998000.00");
    expect(po.totalDiscount.toFixed(2)).toBe("200000.00");
    expect(po.documentDate.toISOString()).toBe("2026-11-26T00:00:00.000Z");
    expect(po.items).toHaveLength(1);
    expect(po.items[0].lineNo).toBe(1);
    expect(po.items[0].lineTotal.toFixed(2)).toBe("1998000.00");

    const audit = await prisma.auditLog.findFirst({ where: { action: "po.create", entityId: id } });
    expect(audit).not.toBeNull();
  });

  it("menyimpan vendor baru ke master (role Vendor) bila diminta", async () => {
    const { id } = await createPoDraft(
      userId,
      makeInput({
        party: {
          source: "NEW",
          name: "PT Baru",
          address: "",
          phone: "",
          email: "",
          taxNumber: "",
          contactName: "",
          saveToMaster: true,
        },
      }),
    );

    const po = await loadPo(id);
    expect(po.partyId).not.toBeNull();

    const party = await prisma.party.findUniqueOrThrow({
      where: { id: po.partyId! },
      include: { roles: true },
    });
    expect(party.roles.map(({ role }) => role)).toEqual(["VENDOR"]);
  });

  it("memakai snapshot dari master dan tidak ikut berubah saat master diubah", async () => {
    const master = await seedParty({ roles: ["VENDOR"] });
    const { id } = await createPoDraft(
      userId,
      makeInput({ party: { source: "MASTER", partyId: master.id } }),
    );

    await prisma.party.update({ where: { id: master.id }, data: { name: "PT Master Berubah" } });

    const po = await loadPo(id);
    expect(po.partyId).toBe(master.id);
    expect(po.partyName).toBe("PT Master");
    expect(po.partySnapshot).toMatchObject({ name: "PT Master", address: "Jl. Master 1" });
  });

  it("menolak vendor yang tidak valid", async () => {
    const customerOnly = await seedParty({ name: "PT Customer", roles: ["CUSTOMER"] });
    const inactive = await seedParty({ name: "PT Mati", isActive: false, roles: ["VENDOR"] });

    for (const partyId of [customerOnly.id, inactive.id, "tidak-ada"]) {
      await expect(
        createPoDraft(userId, makeInput({ party: { source: "MASTER", partyId } })),
      ).rejects.toBeInstanceOf(ValidationError);
    }
    expect(await prisma.purchaseOrder.count()).toBe(0);
  });

  it("menjaga nomor manual tetap unik", async () => {
    const manual = makeInput({ numberingMethod: "MANUAL", documentNumber: "PO/MANUAL/001" });

    await createPoDraft(userId, manual);
    await expect(createPoDraft(userId, manual)).rejects.toBeInstanceOf(ValidationError);
    expect(await prisma.purchaseOrder.count()).toBe(1);
  });

  it("menolak diskon melebihi nilai baris dan tidak menyimpan apa pun", async () => {
    const input = makeInput({
      items: [{ ...baseItem, discountType: "AMOUNT", discountValue: "3000000" }],
    });

    await expect(createPoDraft(userId, input)).rejects.toBeInstanceOf(ValidationError);
    expect(await prisma.purchaseOrder.count()).toBe(0);
  });
});

describe("updatePoDraft", () => {
  it("mengubah header, mengganti item, dan menaikkan versi", async () => {
    const { id } = await createPoDraft(userId, makeInput());

    await updatePoDraft(
      userId,
      id,
      1,
      makeInput({
        reference: "REF-7",
        items: [
          { ...baseItem, name: "Mouse", quantity: "1", unitPrice: "100000", discountValue: "0", taxRate: "0" },
          { ...baseItem, name: "Keyboard", quantity: "1", unitPrice: "200000", discountValue: "0", taxRate: "0" },
        ],
      }),
    );

    const po = await loadPo(id);
    expect(po.version).toBe(2);
    expect(po.reference).toBe("REF-7");
    expect(po.items.map((item) => item.name)).toEqual(["Mouse", "Keyboard"]);
    expect(po.grandTotal.toFixed(2)).toBe("300000.00");

    const audit = await prisma.auditLog.findFirst({ where: { action: "po.update", entityId: id } });
    expect(audit?.metadata).toMatchObject({ changes: { reference: { from: null, to: "REF-7" } } });
  });

  it("menolak versi yang sudah usang", async () => {
    const { id } = await createPoDraft(userId, makeInput());
    await updatePoDraft(userId, id, 1, makeInput({ reference: "A" }));

    await expect(updatePoDraft(userId, id, 1, makeInput({ reference: "B" }))).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect((await loadPo(id)).reference).toBe("A");
  });

  it("menolak mengubah dokumen yang bukan draft", async () => {
    const { id } = await createPoDraft(userId, makeInput());
    await prisma.purchaseOrder.update({
      where: { id },
      data: { status: "ISSUED", documentNumber: "PO/ISSUED/1" },
    });

    await expect(updatePoDraft(userId, id, 1, makeInput())).rejects.toBeInstanceOf(ConflictError);
  });

  it("tidak mengizinkan draft bernomor otomatis berpindah ke manual, tetapi menjaga nomornya", async () => {
    const { id } = await createPoDraft(userId, makeInput());
    await prisma.purchaseOrder.update({ where: { id }, data: { documentNumber: "PO/ALLOC/1" } });

    await expect(
      updatePoDraft(userId, id, 1, makeInput({ numberingMethod: "MANUAL", documentNumber: "PO/NEW/1" })),
    ).rejects.toBeInstanceOf(ValidationError);

    await updatePoDraft(userId, id, 1, makeInput({ reference: "tetap" }));
    expect((await loadPo(id)).documentNumber).toBe("PO/ALLOC/1");
  });

  it("mengosongkan nomor saat berpindah dari manual ke otomatis", async () => {
    const { id } = await createPoDraft(
      userId,
      makeInput({ numberingMethod: "MANUAL", documentNumber: "PO/MANUAL/9" }),
    );

    await updatePoDraft(userId, id, 1, makeInput({ numberingMethod: "AUTO" }));
    expect((await loadPo(id)).documentNumber).toBeNull();
  });
});

describe("deletePoDraft", () => {
  it("menghapus draft beserta itemnya dan mencatat audit", async () => {
    const { id } = await createPoDraft(userId, makeInput());

    await deletePoDraft(userId, id);

    expect(await prisma.purchaseOrder.count()).toBe(0);
    expect(await prisma.purchaseOrderItem.count()).toBe(0);
    expect(await prisma.auditLog.findFirst({ where: { action: "po.delete", entityId: id } })).not.toBeNull();
  });

  it("menolak menghapus dokumen yang bukan draft", async () => {
    const { id } = await createPoDraft(userId, makeInput());
    await prisma.purchaseOrder.update({
      where: { id },
      data: { status: "ISSUED", documentNumber: "PO/ISSUED/2" },
    });

    await expect(deletePoDraft(userId, id)).rejects.toBeInstanceOf(ConflictError);
    expect(await prisma.purchaseOrder.count()).toBe(1);
  });
});

describe("searchVendors", () => {
  it("hanya mengembalikan pihak aktif yang berole Vendor", async () => {
    await seedParty({ name: "PT Alpha Jaya", roles: ["VENDOR"] });
    await seedParty({ name: "PT Alpha Mati", isActive: false, roles: ["VENDOR"] });
    await seedParty({ name: "PT Alpha Customer", roles: ["CUSTOMER"] });
    await seedParty({ name: "PT Beta", roles: ["VENDOR", "CUSTOMER"] });

    const alpha = await searchVendors("alpha");
    expect(alpha.map((vendor) => vendor.name)).toEqual(["PT Alpha Jaya"]);

    const all = await searchVendors("");
    expect(all.map((vendor) => vendor.name)).toEqual(["PT Alpha Jaya", "PT Beta"]);
  });
});