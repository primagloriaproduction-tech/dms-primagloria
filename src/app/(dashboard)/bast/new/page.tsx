import type { Metadata } from "next";
import { BastForm } from "@/features/bast/components/bast-form";
import { buildEmptyBastForm } from "@/features/bast/bast.mapper";
import { loadBastFormContext } from "@/features/bast/services/bast-form.service";
import { getJakartaDateOnly } from "@/lib/format-date";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Buat BAST" };

export default async function NewBastPage() {
  await requireUser();

  const context = await loadBastFormContext(null);
  const defaultValues = buildEmptyBastForm({
    today: getJakartaDateOnly(),
    defaultLetterheadId: context.letterheads.find((letterhead) => letterhead.isDefault)?.id ?? "",
    statementDefaults: context.statementDefaults,
    notesDefault: context.notesDefault,
    companySigner: context.companySigner,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Buat BAST</h1>
      <BastForm
        defaultValues={defaultValues}
        context={context}
        initialParties={{ handover: null, receiver: null }}
      />
    </div>
  );
}