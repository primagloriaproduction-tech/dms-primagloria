"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadCompanyLogoAction } from "../actions/company.actions";
import { COMPANY_LOGO_MAX_BYTES } from "../company.constants";

export function CompanyLogoCard({ logoUrl }: { logoUrl: string | null }) {
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; // diambil sebelum await
    const formData = new FormData(form);
    const file = formData.get("logo");

    // Pengecekan di browser hanya untuk kenyamanan; validasi sebenarnya di server.
    if (!(file instanceof File) || file.size === 0) {
      setError("Pilih file logo terlebih dahulu.");
      return;
    }
    if (file.size > COMPANY_LOGO_MAX_BYTES) {
      setError("Ukuran file melebihi 2 MB.");
      return;
    }

    setError(null);
    setIsUploading(true);
    const result = await uploadCompanyLogoAction(formData);
    setIsUploading(false);

    if (!result.ok) {
      setError(result.fieldErrors?.logo?.[0] ?? result.message);
      return;
    }

    form.reset();
    toast.success("Logo diperbarui.");
  }

  return (
    <div className="space-y-4">
      <div className="flex h-32 items-center justify-center rounded-md border bg-muted/40 p-3">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- gambar dari route berotorisasi, tidak perlu optimasi
          <img src={logoUrl} alt="Logo perusahaan" className="max-h-full max-w-full object-contain" />
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada logo</p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <Input name="logo" type="file" accept="image/png,image/jpeg" />
        <p className="text-xs text-muted-foreground">PNG atau JPG, maksimal 2 MB.</p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" variant="outline" disabled={isUploading}>
          {isUploading ? "Mengunggah..." : "Unggah logo"}
        </Button>
      </form>
    </div>
  );
}