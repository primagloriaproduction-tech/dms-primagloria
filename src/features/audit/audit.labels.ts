const DOCUMENT_ACTION_LABELS: Record<string, string> = {
  create: "Draft dibuat",
  update: "Draft diubah",
  issue: "Diterbitkan",
  "issue.failed": "Penerbitan gagal",
  "pdf.download": "PDF dibuka atau diunduh",
  cancel: "Dibatalkan",
  "replacement.create": "Dibuat sebagai pengganti",
  delete: "Draft dihapus",
  login: "Masuk ke aplikasi",
  "login.failed": "Login gagal",
};

/** "po.issue.failed" dan "bast.issue.failed" berbagi label yang sama. */
export function describeDocumentAction(action: string): string {
  const name = action.slice(action.indexOf(".") + 1);
  return DOCUMENT_ACTION_LABELS[name] ?? action;
}

/** Keterangan tambahan yang berguna bagi pengguna. Metadata lain tidak ditampilkan. */
export function describeAuditDetail(metadata: unknown): string | null {
  if (typeof metadata !== "object" || metadata === null) return null;

  const { reason, replacedNumber, email } = metadata as Record<string, unknown>;
  if (typeof reason === "string") return `Alasan: ${reason}`;
  if (typeof replacedNumber === "string") return `Menggantikan ${replacedNumber}`;
  if (typeof email === "string") return `Email: ${email}`;
  return null;
}