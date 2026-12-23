import { describe, expect, it } from "vitest";
import { formatIdr, formatQuantity } from "@/lib/format-number";

describe("formatIdr", () => {
  it("tanpa desimal bila nilainya bulat", () => {
    expect(formatIdr("1998000.00")).toBe("Rp 1.998.000");
    expect(formatIdr("0")).toBe("Rp 0");
    expect(formatIdr("1234567890123.00")).toBe("Rp 1.234.567.890.123");
  });

  it("dengan sen bila ada", () => {
    expect(formatIdr("1998000.50")).toBe("Rp 1.998.000,50");
    expect(formatIdr("999.99")).toBe("Rp 999,99");
  });
});

describe("formatQuantity", () => {
  it("membuang nol di belakang koma", () => {
    expect(formatQuantity("2.500")).toBe("2,5");
    expect(formatQuantity("10.000")).toBe("10");
    expect(formatQuantity("1234.125")).toBe("1.234,125");
  });
});