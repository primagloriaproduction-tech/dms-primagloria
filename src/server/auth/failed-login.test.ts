import { describe, expect, it } from "vitest";
import { buildFailedLoginAudit } from "./failed-login";

describe("audit login gagal", () => {
  it("mencatat email dan IP tanpa password", () => {
    const audit = buildFailedLoginAudit(
      { email: "Admin@Contoh.com", password: "sangat-rahasia" },
      new Headers({ "x-forwarded-for": "10.0.0.1, 10.0.0.2" }),
    );

    expect(audit.metadata).toEqual({ email: "admin@contoh.com" });
    expect(audit.ipAddress).toBe("10.0.0.1");
    expect(JSON.stringify(audit)).not.toContain("sangat-rahasia");
  });

  it("tidak menyimpan isian yang bukan email", () => {
    expect(buildFailedLoginAudit({ email: "bukan-email" }).metadata).toEqual({ email: null });
  });
});