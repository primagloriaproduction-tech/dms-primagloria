import { describe, expect, it } from "vitest";
import { findMissingRequirements } from "./bast.issue-rules";

const complete = {
  letterheadId: "kop",
  statement: "Diserahkan.",
  location: "Semarang",
  handoverName: "A",
  receiverName: "B",
  items: [{}],
};

describe("findMissingRequirements", () => {
  it("meloloskan draft yang lengkap", () => {
    expect(findMissingRequirements(complete)).toEqual([]);
  });

  it("menyebut semua yang belum diisi", () => {
    const draft = { ...complete, letterheadId: null, location: null };
    expect(findMissingRequirements(draft).map((r) => r.field)).toEqual(["letterheadId", "location"]);
  });
});