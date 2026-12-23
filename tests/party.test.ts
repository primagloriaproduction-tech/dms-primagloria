import { describe, expect, it } from "vitest";
import { parsePartyFilters } from "@/features/parties/party.filters";
import { partySchema } from "@/features/parties/schemas/party.schema";

const valid = {
  name: "PT Contoh",
  address: "",
  phone: "",
  email: "",
  taxNumber: "",
  contactName: "",
  notes: "",
  roles: ["VENDOR"],
};

describe("partySchema", () => {
  it("menerima data minimal dengan satu role", () => {
    expect(partySchema.safeParse(valid).success).toBe(true);
  });

  it("menolak tanpa role", () => {
    expect(partySchema.safeParse({ ...valid, roles: [] }).success).toBe(false);
  });

  it("menolak role di luar daftar", () => {
    expect(partySchema.safeParse({ ...valid, roles: ["ADMIN"] }).success).toBe(false);
  });

  it("menolak nama kosong dan email tidak valid", () => {
    expect(partySchema.safeParse({ ...valid, name: "  " }).success).toBe(false);
    expect(partySchema.safeParse({ ...valid, email: "x" }).success).toBe(false);
  });
});

describe("parsePartyFilters", () => {
  it("memakai default saat query kosong", () => {
    expect(parsePartyFilters({})).toEqual({ search: "", role: undefined, status: "active" });
  });

  it("membaca nilai valid", () => {
    expect(parsePartyFilters({ q: " abc ", role: "VENDOR", status: "all" })).toEqual({
      search: "abc",
      role: "VENDOR",
      status: "all",
    });
  });

  it("mengabaikan nilai di luar daftar", () => {
    expect(parsePartyFilters({ role: "HACK", status: "x" })).toMatchObject({
      role: undefined,
      status: "active",
    });
  });
});