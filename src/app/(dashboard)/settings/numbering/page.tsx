import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NumberingConfigForm } from "@/features/numbering/components/numbering-config-form";
import { DOCUMENT_TYPE_LABELS } from "@/features/numbering/numbering.constants";
import { listNumberingConfigs } from "@/features/numbering/services/numbering.service";
import { getJakartaYearMonth } from "@/lib/format-date";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Penomoran Dokumen" };

export default async function NumberingSettingsPage() {
  await requireUser();

  const configs = await listNumberingConfigs();
  const sample = getJakartaYearMonth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Penomoran Dokumen</h1>
        <p className="text-sm text-muted-foreground">
          Format ini dipakai untuk nomor otomatis. Perubahan hanya berlaku untuk nomor berikutnya,
          nomor yang sudah terbit tidak berubah.
        </p>
      </div>

      <div
        role="note"
        className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
      >
        <strong>Menunggu konfirmasi bisnis:</strong> format nomor resmi PO dan BAST belum
        disahkan. Nilai awal hanyalah contoh dari PRD dan dapat diubah di sini.
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {configs.map((config) => (
          <Card key={config.id}>
            <CardHeader>
              <CardTitle>{DOCUMENT_TYPE_LABELS[config.documentType]}</CardTitle>
              <CardDescription>Urutan PO dan BAST dihitung terpisah.</CardDescription>
            </CardHeader>
            <CardContent>
              <NumberingConfigForm
                documentType={config.documentType}
                sample={sample}
                defaultValues={{
                  prefix: config.prefix,
                  formatTemplate: config.formatTemplate,
                  padding: config.padding,
                  resetPolicy: config.resetPolicy,
                }}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}