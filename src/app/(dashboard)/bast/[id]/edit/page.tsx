import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DeleteDraftButton } from "@/components/document/delete-draft-button";
import { deleteBastDraftAction } from "@/features/bast/actions/bast.actions";
import { BastForm } from "@/features/bast/components/bast-form";
import { toBastFormValues, toInitialParty } from "@/features/bast/bast.mapper";
import { loadBastFormContext } from "@/features/bast/services/bast-form.service";
import { findBast } from "@/features/bast/services/bast-draft.service";
import { requireUser } from "@/server/auth/dal";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Ubah BAST" };

export default async function EditBastPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();

  const { id } = await params;
  const bast = await findBast(id);
  if (!bast) notFound();
  if (bast.status !== "DRAFT") redirect(`/bast/${bast.id}`); // detail dokumen terbit: Langkah 4.7

  const context = await loadBastFormContext(bast.letterheadId);
  const { values, version } = toBastFormValues(bast);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Ubah BAST</h1>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/documents/bast/${bast.id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            Preview PDF
          </a>
          <DeleteDraftButton
            label={bast.documentNumber ?? `${bast.handoverName} dan ${bast.receiverName}`}
            action={deleteBastDraftAction.bind(null, bast.id)}
            redirectTo="/bast"
          />
        </div>
      </div>
      <BastForm
        defaultValues={values}
        context={context}
        initialParties={{
          handover: toInitialParty(bast.handoverPartyId, bast.handoverSnapshot),
          receiver: toInitialParty(bast.receiverPartyId, bast.receiverSnapshot),
        }}
        existing={{
          id: bast.id,
          version,
          allocatedNumber: bast.numberingMethod === "AUTO" ? bast.documentNumber : null,
        }}
      />
    </div>
  );
}