import { describe, expect, it } from "vitest";
import { getPagination, parsePage } from "@/lib/pagination";

describe("parsePage", () => {
  it("memakai halaman 1 untuk nilai tidak valid", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-3")).toBe(1);
  });

  it("membaca halaman valid, termasuk dari array", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage(["2", "5"])).toBe(2);
  });
});

describe("getPagination", () => {
  it("menangani data kosong", () => {
    expect(getPagination(0, 1)).toMatchObject({ page: 1, totalPages: 1, skip: 0 });
  });

  it("menghitung skip dan total halaman", () => {
    expect(getPagination(45, 2)).toMatchObject({ totalPages: 3, skip: 20, take: 20 });
  });

  it("membatasi halaman yang melebihi total", () => {
    expect(getPagination(45, 9)).toMatchObject({ page: 3, skip: 40 });
  });
});