import { describe, expect, it } from "vitest";
import {
  buildLetterheadFormData,
  validateLetterheadFormInput,
} from "@/features/letterheads/letterhead.client-validation";

const png = (size = 1000) => new File([new Uint8Array(size)], "kop.png", { type: "image/png" });

describe("validateLetterheadFormInput", () => {
  it("menerima kop library dengan nama dan file", () => {
    expect(validateLetterheadFormInput({ name: "Kop A", scope: "LIBRARY", file: png() })).toEqual({});
  });

  it("mewajibkan nama untuk kop library, tidak untuk kop sekali pakai", () => {
    expect(validateLetterheadFormInput({ name: "  ", scope: "LIBRARY", file: png() })).toHaveProperty("name");
    expect(validateLetterheadFormInput({ name: "", scope: "DOCUMENT_ONLY", file: png() })).toEqual({});
  });

  it("mewajibkan file yang tidak kosong dan tidak lebih dari 5 MB", () => {
    expect(validateLetterheadFormInput({ name: "A", scope: "LIBRARY", file: null })).toHaveProperty("file");
    expect(validateLetterheadFormInput({ name: "A", scope: "LIBRARY", file: png(0) })).toHaveProperty("file");
    expect(
      validateLetterheadFormInput({ name: "A", scope: "LIBRARY", file: png(6 * 1024 * 1024) }),
    ).toHaveProperty("file");
  });
});

describe("buildLetterheadFormData", () => {
  it("menyusun field yang dikenali server", () => {
    const formData = buildLetterheadFormData({
      name: "  Kop A  ",
      scope: "LIBRARY",
      file: png(),
      makeDefault: true,
    });

    expect(formData.get("name")).toBe("Kop A");
    expect(formData.get("scope")).toBe("LIBRARY");
    expect(formData.get("makeDefault")).toBe("true");
    expect(formData.get("file")).toBeInstanceOf(File);
  });

  it("kop sekali pakai tidak pernah menjadi default", () => {
    const formData = buildLetterheadFormData({
      name: "",
      scope: "DOCUMENT_ONLY",
      file: png(),
      makeDefault: true,
    });

    expect(formData.get("makeDefault")).toBe("false");
  });
});