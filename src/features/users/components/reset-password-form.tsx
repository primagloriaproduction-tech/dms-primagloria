"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { applyFieldErrors } from "@/components/forms/apply-field-errors";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PASSWORD_MIN_LENGTH } from "@/lib/schemas/password";
import { resetUserPasswordAction } from "../actions/user.actions";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas/user.schema";

export function ResetPasswordForm({ userId }: { userId: string }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "" },
  });

  async function onSubmit(values: ResetPasswordInput) {
    const result = await resetUserPasswordAction(userId, values);

    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      toast.error(result.message);
      return;
    }

    toast.success("Password direset. Semua sesi pengguna dicabut.");
    router.push("/settings/users");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4" noValidate>
      <FormField
        label="Password sementara baru"
        htmlFor="newPassword"
        hint={`Minimal ${PASSWORD_MIN_LENGTH} karakter. Pengguna harus masuk ulang dengan password ini.`}
        error={errors.newPassword?.message}
      >
        <Input id="newPassword" type="text" autoComplete="off" {...register("newPassword")} />
      </FormField>

      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Reset password"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/settings/users")}>
          Batal
        </Button>
      </div>
    </form>
  );
}