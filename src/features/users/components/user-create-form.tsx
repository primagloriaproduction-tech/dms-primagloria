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
import { createUserAction } from "../actions/user.actions";
import { createUserSchema, type CreateUserInput } from "../schemas/user.schema";

export function UserCreateForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function onSubmit(values: CreateUserInput) {
    const result = await createUserAction(values);

    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      toast.error(result.message);
      return;
    }

    toast.success("Pengguna ditambahkan.");
    router.push("/settings/users");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4" noValidate>
      <FormField label="Nama" htmlFor="name" error={errors.name?.message}>
        <Input id="name" autoComplete="off" {...register("name")} />
      </FormField>

      <FormField label="Email" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="off" {...register("email")} />
      </FormField>

      <FormField
        label="Password awal"
        htmlFor="password"
        hint={`Minimal ${PASSWORD_MIN_LENGTH} karakter. Sampaikan ke pengguna, lalu minta ia menggantinya lewat menu Ubah Password.`}
        error={errors.password?.message}
      >
        <Input id="password" type="text" autoComplete="off" {...register("password")} />
      </FormField>

      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Simpan"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/settings/users")}>
          Batal
        </Button>
      </div>
    </form>
  );
}