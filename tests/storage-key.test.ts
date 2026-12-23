import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { assertValidStorageKey, buildStorageKey } from "@/server/storage/storage-key";

describe("buildStorageKey", () => {
  it("membuat key dengan folder dan UUID", () => {
    expect(buildStorageKey("company", "png")).toMatch(
      /^company\/[0-9a-f-]{36}\.png$/,
    );
  });

  it("mendukung folder bersarang", () => {
    expect(buildStorageKey("documents/purchase-orders", "pdf")).toMatch(
      /^documents\/purchase-orders\/[0-9a-f-]{36}\.pdf$/,
    );
  });

  it("menolak folder yang berbahaya", () => {
    expect(() => buildStorageKey("../etc", "png")).toThrow();
  });
});

describe("assertValidStorageKey", () => {
  it("menerima key yang valid", () => {
    expect(() => assertValidStorageKey(`letterheads/${randomUUID()}.png`)).not.toThrow();
  });

  it.each([
    "company/../etc/passwd",
    `/absolute/${randomUUID()}.png`,
    "company/logo.png",
    `${randomUUID()}.png`,
  ])("menolak key tidak valid: %s", (key) => {
    expect(() => assertValidStorageKey(key)).toThrow();
  });
});