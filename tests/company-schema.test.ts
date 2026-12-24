import { describe, expect, it } from "vitest";
import { companyProfileSchema } from "@/features/company/schemas/company.schema";

const valid = {
  companyName: "Prima Gloria",
  legalName: "",
  address: "Jl. Contoh No. 1",
  phone: "",
  email: "",
  website: "",
  taxNumber: "",
  defaultPoTerms: "",
  defaultBastStatementGoods: "",
  defaultBastStatementWork: "",
  defaultBastStatementServices: "",
  defaultSignerName: "",
  defaultSignerTitle: "",
  defaultBastNotes: "",
};

describe("companyProfileSchema", () => {
  it("menerima data minimal dengan field opsional kosong", () => {
    expect(companyProfileSchema.safeParse(valid).success).toBe(true);
  });

  it("menolak nama dan alamat kosong", () => {
    const result = companyProfileSchema.safeParse({ ...valid, companyName: " ", address: "" });
    expect(result.success).toBe(false);
  });

  it("menolak email tidak valid, menerima yang valid", () => {
    expect(companyProfileSchema.safeParse({ ...valid, email: "bukan-email" }).success).toBe(false);
    expect(companyProfileSchema.safeParse({ ...valid, email: "a@b.co" }).success).toBe(true);
  });

  it("menolak website tanpa http(s)", () => {
    expect(companyProfileSchema.safeParse({ ...valid, website: "www.contoh.com" }).success).toBe(
      false,
    );
    expect(
      companyProfileSchema.safeParse({ ...valid, website: "https://contoh.com" }).success,
    ).toBe(true);
  });
});