import { BAST_REFERENCE_FIELDS } from "@/features/bast/bast.constants";
import type { BastDraftInput } from "@/features/bast/schemas/bast-draft.schema";

export const emptyReferenceFields = Object.fromEntries(
  BAST_REFERENCE_FIELDS.map(({ key }) => [key, ""]),
) as BastDraftInput["referenceFields"];

export const emptyServiceDetails = {
  periodStart: "",
  periodEnd: "",
  contractInfo: "",
  additionalInfo: "",
};

const blankItem = {
  name: "",
  description: "",
  quantity: "",
  unit: "",
  condition: "",
  result: "",
  completionDate: "",
  workLocation: "",
  closedWorkOrderNumber: "",
  installationId: "",
  int: "",
  iix: "",
  installationAddress: "",
  notes: "",
};

export const goodsItem = { ...blankItem, name: "Router", quantity: "2", unit: "unit", condition: "Baik" };
export const workItem = {
  ...blankItem,
  name: "Instalasi jaringan",
  description: "Pemasangan kabel",
  result: "Selesai dan berfungsi",
  completionDate: "2026-11-25",
  workLocation: "Gedung A",
};
export const serviceItem = { ...blankItem, name: "Layanan internet 100 Mbps", description: "Dedicated" };

/** Default: BAST barang, perusahaan sebagai penyerah, penerima diketik. */
export function makeBastInput(overrides: Partial<BastDraftInput> = {}): BastDraftInput {
  return {
    type: "GOODS",
    numberingMethod: "AUTO",
    documentNumber: "",
    documentDate: "2026-11-30",
    location: "Semarang",
    statement: "Pernyataan uji.",
    notes: "",
    handover: { source: "COMPANY" },
    handoverSignerName: "Penandatangan A",
    handoverSignerTitle: "Manajer",
    receiver: {
      source: "NEW",
      name: "PT Penerima",
      address: "Jl. Penerima 1",
      phone: "",
      email: "",
      taxNumber: "",
      contactName: "Budi",
      saveToMaster: false,
      role: "CUSTOMER",
    },
    receiverSignerName: "Budi",
    receiverSignerTitle: "",
    letterheadId: "",
    referenceFields: { ...emptyReferenceFields },
    serviceDetails: { ...emptyServiceDetails },
    items: [{ ...goodsItem }],
    ...overrides,
  };
}