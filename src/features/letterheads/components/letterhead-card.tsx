import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes } from "@/lib/format-bytes";
import { LETTERHEAD_ALIGNMENT_LABELS } from "../letterhead.constants";
import type { LetterheadView } from "../letterhead.types";
import { LetterheadActions } from "./letterhead-actions";
import { LetterheadImage } from "./letterhead-image";
import { LetterheadSettingsForm } from "./letterhead-settings-form";

function usageText(usageCount: number | null): string {
  if (!usageCount) return "Belum dipakai dokumen BAST.";
  return `Dipakai oleh ${usageCount} dokumen BAST.`;
}

export function LetterheadCard({ letterhead }: { letterhead: LetterheadView }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="truncate">{letterhead.name}</CardTitle>
            <CardDescription>
              {letterhead.widthPx} × {letterhead.heightPx} px · {formatBytes(letterhead.fileSizeBytes)}
            </CardDescription>
          </div>
          <div className="flex shrink-0 gap-1">
            {letterhead.isDefault ? <Badge>Default</Badge> : null}
            {!letterhead.isActive ? <Badge variant="outline">Nonaktif</Badge> : null}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex h-28 items-center justify-center overflow-hidden rounded-md border bg-white p-2">
          <LetterheadImage
            id={letterhead.id}
            alt={`Kop ${letterhead.name}`}
            className="max-h-full max-w-full object-contain"
          />
        </div>

        <div className="space-y-1 text-sm text-muted-foreground">
          <p>
            Lebar {letterhead.widthMm} mm · {LETTERHEAD_ALIGNMENT_LABELS[letterhead.alignment]} · margin
            atas {letterhead.marginTopMm} mm · jarak ke judul {letterhead.gapBottomMm} mm
          </p>
          <p className="text-xs">{usageText(letterhead.usageCount)}</p>
        </div>

        <LetterheadActions letterhead={letterhead} />

        <details className="rounded-md border p-3">
          <summary className="cursor-pointer text-sm font-medium">Pengaturan tampilan di halaman</summary>
          <div className="pt-4">
            <LetterheadSettingsForm letterhead={letterhead} />
          </div>
        </details>
      </CardContent>
    </Card>
  );
}