import { describe, expect, it } from "vitest";
import { passwordSchema } from "@/lib/schemas/password";
import { changePasswordSchema, createUserSchema } from "@/features/users/schemas/user.schema";

describe("passwordSchema", () => {
  it("menolak password pendek dan menerima batas minimal", () => {
    expect(passwordSchema.safeParse("123456789").success).toBe(false);
    expect(passwordSchema.safeParse("1234567890").success).toBe(true);
  });
});

describe("createUserSchema", () => {
  const valid = { name: "Admin Dua", email: "Admin2@Contoh.com", password: "password-panjang" };

  it("menerima data valid dan menormalkan email ke huruf kecil", () => {
    const result = createUserSchema.safeParse(valid);
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("admin2@contoh.com");
  });

  it("menolak email tidak valid dan password pendek", () => {
    expect(createUserSchema.safeParse({ ...valid, email: "x" }).success).toBe(false);
    expect(createUserSchema.safeParse({ ...valid, password: "pendek" }).success).toBe(false);
  });
});

describe("changePasswordSchema", () => {
  const valid = {
    currentPassword: "password-lama-ok",
    newPassword: "password-baru-ok",
    confirmPassword: "password-baru-ok",
  };

  it("menerima input valid", () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
  });

  it("menolak konfirmasi yang tidak sama", () => {
    expect(changePasswordSchema.safeParse({ ...valid, confirmPassword: "beda-beda-beda" }).success).toBe(false);
  });

  it("menolak password baru yang sama dengan password lama", () => {
    const same = { ...valid, newPassword: valid.currentPassword, confirmPassword: valid.currentPassword };
    expect(changePasswordSchema.safeParse(same).success).toBe(false);
  });
});