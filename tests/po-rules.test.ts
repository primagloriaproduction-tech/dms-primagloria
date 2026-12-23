import { describe, expect, it } from "vitest";
import { isCompanyProfileReady } from "@/features/company/company-snapshot";
import { isIssuingStale } from "@/features/documents/issuing/issuing.rules";
import { sha256Hex } from "@/lib/hash";

const NOW = new Date("2026-11-27T10:00:00Z");
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

describe("isIssuingStale", () => {
  it("macet bila lebih dari 5 menit atau tidak punya waktu mulai", () => {
    expect(isIssuingStale(minutesAgo(6), NOW)).toBe(true);
    expect(isIssuingStale(null, NOW)).toBe(true);
  });

  it("belum macet pada batas 5 menit atau kurang", () => {
    expect(isIssuingStale(minutesAgo(5), NOW)).toBe(false);
    expect(isIssuingStale(minutesAgo(1), NOW)).toBe(false);
  });
});

describe("isCompanyProfileReady", () => {
  it("siap bila nama dan alamat diisi sungguhan", () => {
    expect(isCompanyProfileReady({ companyName: "PT A", address: "Jl. Contoh 1" })).toBe(true);
  });

  it("tidak siap bila alamat kosong atau masih placeholder seed", () => {
    expect(isCompanyProfileReady({ companyName: "PT A", address: "  " })).toBe(false);
    expect(
      isCompanyProfileReady({ companyName: "PT A", address: "PENDING - lengkapi di Pengaturan" }),
    ).toBe(false);
  });

  it("tidak siap bila nama kosong", () => {
    expect(isCompanyProfileReady({ companyName: " ", address: "Jl. Contoh 1" })).toBe(false);
  });
});

describe("sha256Hex", () => {
  it("menghasilkan hash yang dikenal", () => {
    expect(sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});