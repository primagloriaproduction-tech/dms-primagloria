import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createBastDraft } from "@/features/bast/services/bast-draft.service";
import { loadBastFormContext } from "@/features/bast/services/bast-form.service";
import { listBasts } from "@/features/bast/services/bast-query.service";
import { prisma } from "@/server/db";
import { makeBastInput } from "../helpers/bast-input";
import { seedLetterhead } from "./helpers/bast-fixtures";
import { seedCompany } from "./helpers/po-fixtures";
import { resetDocumentTables } from "./helpers/reset-db";

let userId: string;

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDocumentTables(prisma);
  const user = await prisma.user.create({ data: { name: "Tester", email: "tester@test.local" } });
  userId = user.id;
  await seedCompany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("loadBastFormContext", () => {
  it("memuat isian awal perusahaan dan hanya kop library yang aktif", async () => {
    await prisma.companyProfile.update({
      where: { id: "singleton" },
      data: {
        legalName: "PT Prima Gloria Indonesia",
        defaultBastStatementGoods: "Redaksi barang",
        defaultBastStatementWork: "Redaksi kerja",
        defaultBastStatementServices: "Redaksi jasa",
        defaultSignerName: "Direktur Uji",
        defaultSignerTitle: "Direktur",
      },
    });
    const active = await seedLetterhead(userId, { name: "Aktif" });
    await prisma.bastLetterhead.update({ where: { id: active.id }, data: { isDefault: true } });
    await seedLetterhead(userId, { name: "Nonaktif", isActive: false });
    await seedLetterhead(userId, { name: "Sekali pakai", scope: "DOCUMENT_ONLY" });

    const context = await loadBastFormContext(null);

    expect(context.letterheads.map((letterhead) => letterhead.name)).toEqual(["Aktif"]);
    expect(context.letterheads[0].isDefault).toBe(true);
    expect(context).toMatchObject({
      companyName: "PT Prima Gloria Indonesia",
      companySigner: { name: "Direktur Uji", title: "Direktur" },
      statementDefaults: { GOODS: "Redaksi barang", WORK: "Redaksi kerja", SERVICES: "Redaksi jasa" },
    });
  });

  it("memakai nama perusahaan dan isian kosong bila belum ada isian awal", async () => {
    const context = await loadBastFormContext(null);

    expect(context.companyName).toBe("PT Prima Gloria");
    expect(context.companySigner).toEqual({ name: "", title: "" });
    expect(context.statementDefaults).toEqual({ GOODS: "", WORK: "", SERVICES: "" });
  });

  it("menyertakan kop yang terpasang pada draft walau nonaktif atau sekali pakai", async () => {
    const attached = await seedLetterhead(userId, { name: "Terpasang", scope: "DOCUMENT_ONLY" });

    const context = await loadBastFormContext(attached.id);

    expect(context.letterheads.map((letterhead) => letterhead.id)).toEqual([attached.id]);
  });
});

describe("listBasts", () => {
  it("mengurutkan dari yang terbaru dan membatasi 20 baris per halaman", async () => {
    for (let index = 0; index <= 20; index += 1) {
      await createBastDraft(
        userId,
        makeBastInput({
          receiver: {
            source: "NEW",
            name: `Penerima ${index}`,
            address: "",
            phone: "",
            email: "",
            taxNumber: "",
            contactName: "",
            saveToMaster: false,
            role: "CUSTOMER",
          },
        }),
      );
    }

    const filters = { search: "" };
    const first = await listBasts(filters, 1);
    expect(first.pagination).toMatchObject({ total: 21, totalPages: 2 });
    expect(first.items).toHaveLength(20);
    expect(first.items[0].receiverName).toBe("Penerima 20");

    const second = await listBasts(filters, 2);
    expect(second.items.map((item) => item.receiverName)).toEqual(["Penerima 0"]);
  }, 60_000);
});