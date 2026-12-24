import { describe, expect, it } from "vitest";
import {
  buildBastItemRows,
  buildReferenceFields,
  buildTypeDetails,
  defaultNewPartyRole,
  deriveCompanySide,
} from "@/features/bast/bast.builders";
import { ValidationError } from "@/server/errors";
import { emptyReferenceFields, emptyServiceDetails, goodsItem, makeBastInput, serviceItem, workItem } from "./helpers/bast-input";

describe("deriveCompanySide", () => {
  const external = makeBastInput().receiver;

  it("menentukan sisi perusahaan dari sumber pihak", () => {
    expect(deriveCompanySide({ handover: { source: "COMPANY" }, receiver: external })).toBe("HANDOVER");
    expect(deriveCompanySide({ handover: external, receiver: { source: "COMPANY" } })).toBe("RECEIVER");
    expect(deriveCompanySide({ handover: external, receiver: external })).toBe("NONE");
  });

  it("menolak perusahaan di kedua sisi", () => {
    expect(() =>
      deriveCompanySide({ handover: { source: "COMPANY" }, receiver: { source: "COMPANY" } }),
    ).toThrow(ValidationError);
  });
});

describe("defaultNewPartyRole", () => {
  it("lawan perusahaan adalah Vendor bila perusahaan menerima, selain itu Customer", () => {
    expect(defaultNewPartyRole("RECEIVER")).toBe("VENDOR");
    expect(defaultNewPartyRole("HANDOVER")).toBe("CUSTOMER");
    expect(defaultNewPartyRole("NONE")).toBe("CUSTOMER");
  });
});

describe("buildBastItemRows", () => {
  it("BAST barang menyimpan kuantitas, satuan, dan kondisi", () => {
    const [row] = buildBastItemRows(makeBastInput());
    expect(row).toMatchObject({
      lineNo: 1,
      name: "Router",
      quantity: "2",
      unit: "unit",
      attributes: { condition: "Baik" },
    });
  });

  it("atribut menjadi null bila tidak ada yang diisi", () => {
    const [row] = buildBastItemRows(makeBastInput({ items: [{ ...goodsItem, condition: "" }] }));
    expect(row.attributes).toBeNull();
  });

  it("BAST pekerjaan menyimpan hasil, tanggal, dan lokasi per item tanpa kuantitas", () => {
    const [row] = buildBastItemRows(makeBastInput({ type: "WORK", items: [{ ...workItem }] }));
    expect(row).toMatchObject({
      quantity: null,
      unit: null,
      attributes: {
        result: "Selesai dan berfungsi",
        completionDate: "2026-11-25",
        workLocation: "Gedung A",
      },
    });
  });

  it("mengabaikan isian dari jenis lain yang tertinggal", () => {
    const leftover = { ...workItem, quantity: "5", unit: "unit", condition: "Baik" };
    const [row] = buildBastItemRows(makeBastInput({ type: "WORK", items: [leftover] }));

    expect(row.quantity).toBeNull();
    expect(row.unit).toBeNull();
    expect(row.attributes).not.toHaveProperty("condition");
  });

  it("BAST jasa tidak punya atribut item", () => {
    const [row] = buildBastItemRows(makeBastInput({ type: "SERVICES", items: [{ ...serviceItem }] }));
    expect(row.attributes).toBeNull();
    expect(row.quantity).toBeNull();
  });

  it("BAST jasa menyimpan field instalasi sebagai atribut item", () => {
    const [row] = buildBastItemRows(
      makeBastInput({
        type: "SERVICES",
        items: [
          {
            ...serviceItem,
            closedWorkOrderNumber: "WO-123",
            installationId: "INST-1",
            int: "100 Mbps",
            iix: "50 Mbps",
            installationAddress: "Jl. Contoh 1",
          },
        ],
      }),
    );

    expect(row.attributes).toEqual({
      closedWorkOrderNumber: "WO-123",
      installationId: "INST-1",
      int: "100 Mbps",
      iix: "50 Mbps",
      installationAddress: "Jl. Contoh 1",
    });
  });
});

describe("buildTypeDetails", () => {
  const services = (serviceDetails: typeof emptyServiceDetails) =>
    makeBastInput({ type: "SERVICES", serviceDetails });

  it("hanya ada untuk BAST jasa", () => {
    const details = { ...emptyServiceDetails, contractInfo: "Kontrak 123" };

    expect(buildTypeDetails(services(details))).toEqual({
      periodStart: null,
      periodEnd: null,
      contractInfo: "Kontrak 123",
      additionalInfo: null,
    });
    expect(buildTypeDetails(makeBastInput({ type: "GOODS", serviceDetails: details }))).toBeNull();
  });

  it("null bila semua kosong", () => {
    expect(buildTypeDetails(services({ ...emptyServiceDetails }))).toBeNull();
  });
});

describe("buildReferenceFields", () => {
  it("hanya menyimpan field yang diisi", () => {
    expect(
      buildReferenceFields({ ...emptyReferenceFields, customerId: "C-001", contractId: "K-001" }),
    ).toEqual({ customerId: "C-001", contractId: "K-001" });
  });

  it("null bila semua kosong", () => {
    expect(buildReferenceFields({ ...emptyReferenceFields })).toBeNull();
  });
});