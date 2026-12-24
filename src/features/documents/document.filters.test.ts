import { describe, expect, it } from "vitest";
import { isFiltered, parseDocumentFilters } from "./document.filters";

const TYPES = ["GOODS", "SERVICES"] as const;

describe("parseDocumentFilters", () => {
  it("membaca filter yang valid", () => {
    const filters = parseDocumentFilters(
      { q: " router ", type: "GOODS", status: "ISSUED", from: "2026-12-01" },
      TYPES,
    );
    expect(filters).toMatchObject({
      search: "router",
      type: "GOODS",
      status: "ISSUED",
      from: "2026-12-01",
    });
  });

  it("mengabaikan nilai yang tidak dikenal", () => {
    const filters = parseDocumentFilters({ type: "X", status: "Y", from: "kemarin" }, TYPES);
    expect(isFiltered(filters)).toBe(false);
  });
});