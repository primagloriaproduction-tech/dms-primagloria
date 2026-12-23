import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { parsePartySnapshot } from "@/features/parties/party-snapshot";
import { buttonVariants } from "@/components/ui/button";
import { PoForm } from "@/features/purchase-order/components/po-form";
import { toPoFormValues } from "@/features/purchase-order/po.mapper";
import { findPurchaseOrder } from "@/features/purchase-order/services/po-draft.service";
import { requireUser } from "@/server/auth/dal";
import { DeleteDraftButton } from "@/components/document/delete-draft-button";
import { deletePoDraftAction } from "@/features/purchase-order/actions/po.actions";

export const metadata: Metadata = { title: "Ubah Purchase Order" };

export default async function EditPurchaseOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();

  const { id } = await params;
  const po = await findPurchaseOrder(id);
  if (!po) notFound();
    if (po.status !== "DRAFT") redirect(`/purchase-orders/${po.id}`); // detail dokumen terbit: Langkah 3.5

  const { values, version } = toPoFormValues(po);
  const initialVendor = po.partyId
    ? { id: po.partyId, ...parsePartySnapshot(po.partySnapshot) }
    : null;
  const allocatedNumber = po.numberingMethod === "AUTO" ? po.documentNumber : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Ubah Purchase Order</h1>
        <div className="flex gap-2">
          <a
            href={`/api/documents/purchase-orders/${po.id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            Preview PDF
          </a>
          <DeleteDraftButton
            label={po.documentNumber ?? po.partyName}
            action={deletePoDraftAction.bind(null, po.id)}
            redirectTo="/purchase-orders"
          />
        </div>
      </div>
      <PoForm
        defaultValues={values}
        initialVendor={initialVendor}
        existing={{ id: po.id, version, allocatedNumber }}
      />
    </div>
  );
}