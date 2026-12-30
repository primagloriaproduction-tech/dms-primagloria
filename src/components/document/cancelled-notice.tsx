type Props = { reason: string | null; cancelledAtText: string | null };

export function CancelledNotice({ reason, cancelledAtText }: Props) {
  return (
    <div className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
      <p className="font-medium">Dokumen dibatalkan{cancelledAtText ? ` pada ${cancelledAtText}` : ""}.</p>
      <p>Alasan: {reason ?? "-"}</p>
    </div>
  );
}