import { describe, expect, it } from "vitest";
import { diffFields } from "@/lib/diff";
import { collapseWhitespace, emptyToNull } from "@/lib/text";

describe("diffFields", () => {
  it("hanya mengembalikan field yang berubah", () => {
    const before = { a: "x", b: null, c: "tetap" };
    const after = { a: "y", b: "baru", c: "tetap" };

    expect(diffFields(before, after, ["a", "b", "c"])).toEqual({
      a: { from: "x", to: "y" },
      b: { from: null, to: "baru" },
    });
  });

  it("mengembalikan objek kosong jika tidak ada perubahan", () => {
    const value = { a: "x" };
    expect(diffFields(value, { ...value }, ["a"])).toEqual({});
  });
});

describe("text helpers", () => {
  it("emptyToNull", () => {
    expect(emptyToNull("   ")).toBeNull();
    expect(emptyToNull("  isi ")).toBe("isi");
  });

  it("collapseWhitespace", () => {
    expect(collapseWhitespace("  01.234   567 ")).toBe("01.234 567");
  });
});