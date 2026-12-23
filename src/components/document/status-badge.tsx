import { Badge } from "@/components/ui/badge";
import {
  DOCUMENT_STATUS_LABELS,
  type DocumentStatusValue,
} from "@/features/documents/document.constants";

const VARIANTS: Record<DocumentStatusValue, "default" | "secondary" | "destructive" | "outline"> = {
  DRAFT: "outline",
  ISSUING: "secondary",
  ISSUED: "default",
  CANCELLED: "destructive",
};

export function StatusBadge({ status }: { status: DocumentStatusValue }) {
  return <Badge variant={VARIANTS[status]}>{DOCUMENT_STATUS_LABELS[status]}</Badge>;
}