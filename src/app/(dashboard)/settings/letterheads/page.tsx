import type { Metadata } from "next";
import { ImageIcon } from "lucide-react";
import { EmptyState } from "@/components/document/empty-state";
import { FormSection } from "@/components/forms/form-section";
import { LetterheadCard } from "@/features/letterheads/components/letterhead-card";
import { LetterheadUploadForm } from "@/features/letterheads/components/letterhead-upload-form";
import { listLetterheads } from "@/features/letterheads/services/letterhead.service";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Kop Surat" };

export default async function LetterheadsPage() {
  await requireUser();
  const letterheads = await listLetterheads({ includeInactive: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Kop Surat</h1>
        <p className="text-sm text-muted-foreground">
          Library kop untuk dokumen BAST. Kop sekali pakai yang diunggah langsung dari form BAST tidak
          tampil di sini.
        </p>
      </div>

      <div
        role="note"
        className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
      >
        <strong>Menunggu konfirmasi bisnis:</strong> ukuran dan margin kop belum ditetapkan. Nilai awal
        (lebar penuh area cetak, rata tengah, margin atas 10 mm, jarak ke judul 8 mm) dapat diubah per kop.
      </div>

      <FormSection title="Unggah kop baru">
        <LetterheadUploadForm />
      </FormSection>

      {letterheads.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="Belum ada kop surat"
          description="Unggah kop pertama di atas. Kop yang sudah dipakai dokumen terbit tidak akan pernah berubah."
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {letterheads.map((letterhead) => (
            <LetterheadCard key={letterhead.id} letterhead={letterhead} />
          ))}
        </div>
      )}
    </div>
  );
}