import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { allocateDocumentNumber } from "@/features/numbering/services/number-allocator";
import { ConflictError, NotFoundError } from "@/server/errors";
import { createTestPrisma } from "./helpers/test-prisma";

const prisma = createTestPrisma();

const NOVEMBER_2026 = { year: 2026, month: 11 };
const neverTaken = async () => false;

type Overrides = Partial<Parameters<typeof allocateDocumentNumber>[1]>;

function allocateInOwnTransaction(overrides: Overrides = {}) {
  return prisma.$transaction(
    (tx) =>
      allocateDocumentNumber(tx, {
        documentType: "PURCHASE_ORDER",
        period: NOVEMBER_2026,
        isNumberTaken: neverTaken,
        ...overrides,
      }),
    { maxWait: 20_000, timeout: 20_000 },
  );
}

beforeEach(async () => {
  await prisma.documentSequence.deleteMany();
  await prisma.numberingConfig.deleteMany();

  for (const [documentType, prefix] of [
    ["PURCHASE_ORDER", "PO"],
    ["BAST", "BAST"],
  ] as const) {
    await prisma.numberingConfig.create({
      data: {
        documentType,
        prefix,
        formatTemplate: "{PREFIX}/PG/{YYYY}/{SEQ}",
        padding: 4,
        resetPolicy: "YEARLY",
      },
    });
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("allocateDocumentNumber", () => {
  it("menghasilkan nomor berurutan", async () => {
    const numbers = [];
    for (let i = 0; i < 3; i++) numbers.push((await allocateInOwnTransaction()).documentNumber);

    expect(numbers).toEqual(["PO/PG/2026/0001", "PO/PG/2026/0002", "PO/PG/2026/0003"]);
  });

  it("50 alokasi paralel menghasilkan nomor unik tanpa celah", async () => {
    const results = await Promise.all(Array.from({ length: 50 }, () => allocateInOwnTransaction()));

    const numbers = results.map((result) => result.documentNumber);
    const sequences = results.map((result) => result.sequence).sort((a, b) => a - b);

    expect(new Set(numbers).size).toBe(50);
    expect(sequences).toEqual(Array.from({ length: 50 }, (_, index) => index + 1));
  });

  it("memisahkan urutan per periode dan per jenis dokumen", async () => {
    const po2026 = await allocateInOwnTransaction();
    const po2027 = await allocateInOwnTransaction({ period: { year: 2027, month: 1 } });
    const bast2026 = await allocateInOwnTransaction({ documentType: "BAST" });
    const po2026Again = await allocateInOwnTransaction();

    expect(po2026.documentNumber).toBe("PO/PG/2026/0001");
    expect(po2027.documentNumber).toBe("PO/PG/2027/0001");
    expect(bast2026.documentNumber).toBe("BAST/PG/2026/0001");
    expect(po2026Again.documentNumber).toBe("PO/PG/2026/0002");
  });

  it("melompati nomor yang sudah dipakai (mis. nomor manual)", async () => {
    const isNumberTaken = async (number: string) => number === "PO/PG/2026/0002";

    const first = await allocateInOwnTransaction({ isNumberTaken });
    const second = await allocateInOwnTransaction({ isNumberTaken });
    const third = await allocateInOwnTransaction({ isNumberTaken });

    expect(first.documentNumber).toBe("PO/PG/2026/0001");
    expect(second.documentNumber).toBe("PO/PG/2026/0003");
    expect(third.documentNumber).toBe("PO/PG/2026/0004");
  });

  it("membatalkan kenaikan urutan jika transaksi dibatalkan", async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await allocateDocumentNumber(tx, {
          documentType: "PURCHASE_ORDER",
          period: NOVEMBER_2026,
          isNumberTaken: neverTaken,
        });
        throw new Error("batal");
      }),
    ).rejects.toThrow("batal");

    const next = await allocateInOwnTransaction();
    expect(next.documentNumber).toBe("PO/PG/2026/0001");
  });

  it("menyerah dengan ConflictError jika semua nomor sudah dipakai", async () => {
    await expect(
      allocateInOwnTransaction({ isNumberTaken: async () => true, maxAttempts: 3 }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("menolak jika konfigurasi penomoran belum ada", async () => {
    await prisma.numberingConfig.deleteMany();

    await expect(allocateInOwnTransaction()).rejects.toBeInstanceOf(NotFoundError);
  });
});