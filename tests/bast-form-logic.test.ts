import { describe, expect, it } from "vitest";
import { autoSignerFor, shouldReplaceSigner } from "@/features/bast/bast-signer";
import { BAST_TYPES } from "@/features/bast/bast.constants";
import { BAST_ITEM_FIELDS } from "@/features/bast/bast.item-fields";
import { EMPTY_BAST_ITEM, buildEmptyBastForm } from "@/features/bast/bast.mapper";
import { bastDraftSchema } from "@/features/bast/schemas/bast-draft.schema";
import { isUntouchedStatement } from "@/features/bast/bast.builders";

const companySigner = { name: "Direktur Uji", title: "Direktur" };

describe("autoSignerFor", () => {
  it("perusahaan memakai penandatangan bawaan Profil Perusahaan", () => {
    expect(autoSignerFor({ source: "COMPANY" }, companySigner)).toEqual(companySigner);
  });

  it("pihak dari master memakai nama kontaknya", () => {
    expect(autoSignerFor({ source: "MASTER", partyId: "p1" }, companySigner, "Budi")).toEqual({
      name: "Budi",
      title: "",
    });
  });

  it("pihak baru memakai nama kontak yang diketik", () => {
    const party = {
      source: "NEW",
      name: "PT A",
      address: "",
      phone: "",
      email: "",
      taxNumber: "",
      contactName: "Sari",
      saveToMaster: false,
      role: "CUSTOMER",
    } as const;
    expect(autoSignerFor(party, companySigner)).toEqual({ name: "Sari", title: "" });
  });
});

describe("shouldReplaceSigner", () => {
  it("menimpa bila kosong atau masih hasil isian otomatis, tidak bila sudah diketik", () => {
    expect(shouldReplaceSigner("", "Budi")).toBe(true);
    expect(shouldReplaceSigner("Budi", "Budi")).toBe(true);
    expect(shouldReplaceSigner("Budi Santoso", "Budi")).toBe(false);
  });
});

describe("konfigurasi field item", () => {
  it("semua nama field adalah field item yang sah dan tidak ganda per jenis", () => {
    const validNames = Object.keys(EMPTY_BAST_ITEM);

    for (const type of BAST_TYPES) {
      const names = BAST_ITEM_FIELDS[type].map((field) => field.name);
      expect(new Set(names).size).toBe(names.length);
      names.forEach((name) => expect(validNames).toContain(name));
    }
  });

  it("BAST barang menampilkan field yang diwajibkan skema", () => {
    const names = BAST_ITEM_FIELDS.GOODS.map((field) => field.name);
    expect(names).toEqual(expect.arrayContaining(["name", "quantity", "unit"]));
  });
});

describe("buildEmptyBastForm", () => {
  const form = buildEmptyBastForm({
    today: "2026-12-02",
    defaultLetterheadId: "kop-1",
    statementDefaults: { GOODS: "Redaksi barang", WORK: "Redaksi kerja", SERVICES: "Redaksi jasa" },
    companySigner,
    notesDefault: "Catatan bawaan",
  });

  it("BAST barang, perusahaan sebagai penyerah, dengan isian awal dari perusahaan", () => {
    expect(form).toMatchObject({
      type: "GOODS",
      numberingMethod: "AUTO",
      documentDate: "2026-12-02",
      statement: "Redaksi barang",
      notes: "Catatan bawaan",
      handover: { source: "COMPANY" },
      handoverSignerName: "Direktur Uji",
      handoverSignerTitle: "Direktur",
      receiver: { source: "MASTER", partyId: "" },
      letterheadId: "kop-1",
    });
    expect(form.items).toEqual([EMPTY_BAST_ITEM]);
  });

  it("belum valid sampai pihak penerima dan item diisi", () => {
    const result = bastDraftSchema.safeParse(form);
    expect(result.success).toBe(false);

    const paths = result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["receiver.partyId", "items.0.name", "items.0.unit"]));
  });
});

describe("isUntouchedStatement", () => {
  const defaults = { GOODS: "Redaksi barang", WORK: "Redaksi kerja", SERVICES: "Redaksi jasa" };

  it("belum diubah bila kosong atau sama dengan redaksi awal jenis mana pun", () => {
    expect(isUntouchedStatement("", defaults)).toBe(true);
    expect(isUntouchedStatement("Redaksi barang", defaults)).toBe(true);
    expect(isUntouchedStatement("Redaksi jasa", defaults)).toBe(true);
  });

  it("sudah diubah bila berbeda dari semua redaksi awal", () => {
    expect(isUntouchedStatement("Redaksi barang yang saya ubah", defaults)).toBe(false);
  });
});