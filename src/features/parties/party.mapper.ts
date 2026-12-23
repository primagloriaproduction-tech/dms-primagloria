import type { PartyWithRoles } from "./party.types";
import type { PartyInput } from "./schemas/party.schema";
import { collapseWhitespace, emptyToNull } from "@/lib/text";
import type { PartyValues } from "./party.types";

export const EMPTY_PARTY_FORM: PartyInput = {
  name: "",
  address: "",
  phone: "",
  email: "",
  taxNumber: "",
  contactName: "",
  notes: "",
  roles: [],
};

export function toPartyFormValues(party: PartyWithRoles): PartyInput {
  return {
    name: party.name,
    address: party.address ?? "",
    phone: party.phone ?? "",
    email: party.email ?? "",
    taxNumber: party.taxNumber ?? "",
    contactName: party.contactName ?? "",
    notes: party.notes ?? "",
    roles: party.roles.map(({ role }) => role),
  };
}

export function toPartyValues(input: Omit<PartyInput, "roles">): PartyValues {
  return {
    name: collapseWhitespace(input.name),
    address: emptyToNull(input.address),
    phone: emptyToNull(input.phone),
    email: emptyToNull(input.email),
    taxNumber: emptyToNull(collapseWhitespace(input.taxNumber)),
    contactName: emptyToNull(input.contactName),
    notes: emptyToNull(input.notes),
  };
}