import { describe, expect, it } from "vitest";
import { partySnapshotFromCompany } from "@/features/parties/party-snapshot";

const company = {
  companyName: "Prima Gloria",
  legalName: "PT Prima Gloria Indonesia",
  address: "Jl. Contoh 1",
  phone: "024-123",
  email: "info@pg.test",
  taxNumber: "01.234",
};

describe("partySnapshotFromCompany", () => {
  it("memakai nama legal bila ada", () => {
    expect(partySnapshotFromCompany(company)).toEqual({
      name: "PT Prima Gloria Indonesia",
      address: "Jl. Contoh 1",
      phone: "024-123",
      email: "info@pg.test",
      taxNumber: "01.234",
      contactName: null,
    });
  });

  it("memakai nama perusahaan bila nama legal kosong", () => {
    expect(partySnapshotFromCompany({ ...company, legalName: null }).name).toBe("Prima Gloria");
  });
});