import { describe, expect, it } from "vitest";
import { computeLetterheadPlacement } from "@/features/letterheads/letterhead.placement";

const base = {
  widthMm: 170,
  alignment: "CENTER",
  marginTopMm: 10,
  gapBottomMm: 8,
  widthPx: 2480,
  heightPx: 300,
} as const;

describe("computeLetterheadPlacement", () => {
  it("lebar penuh area cetak: mengikuti margin kiri 20 mm", () => {
    const placement = computeLetterheadPlacement(base);

    expect(placement.leftMm).toBeCloseTo(20);
    expect(placement.widthMm).toBe(170);
    expect(placement.topMm).toBe(10);
  });

  it("menjaga rasio aspek dan menghitung posisi judul", () => {
    const placement = computeLetterheadPlacement(base);

    expect(placement.heightMm).toBeCloseTo((170 * 300) / 2480);
    expect(placement.titleTopMm).toBeCloseTo(10 + placement.heightMm + 8);
  });

  it("gambar lebih sempit mengikuti posisi di dalam area cetak", () => {
    const narrow = { ...base, widthMm: 100 };

    expect(computeLetterheadPlacement({ ...narrow, alignment: "LEFT" }).leftMm).toBeCloseTo(20);
    expect(computeLetterheadPlacement({ ...narrow, alignment: "CENTER" }).leftMm).toBeCloseTo(55);
    expect(computeLetterheadPlacement({ ...narrow, alignment: "RIGHT" }).leftMm).toBeCloseTo(90);
  });

  it("gambar lebih lebar dari area cetak membentang di seluruh halaman", () => {
    const wide = { ...base, widthMm: 190 };

    expect(computeLetterheadPlacement({ ...wide, alignment: "LEFT" }).leftMm).toBeCloseTo(0);
    expect(computeLetterheadPlacement({ ...wide, alignment: "CENTER" }).leftMm).toBeCloseTo(10);
    expect(computeLetterheadPlacement({ ...wide, alignment: "RIGHT" }).leftMm).toBeCloseTo(20);
    expect(computeLetterheadPlacement({ ...base, widthMm: 210 }).leftMm).toBeCloseTo(0);
  });

  it("membatasi lebar pada rentang halaman", () => {
    expect(computeLetterheadPlacement({ ...base, widthMm: 500 }).widthMm).toBe(210);
    expect(computeLetterheadPlacement({ ...base, widthMm: -5 }).widthMm).toBe(0);
  });
});