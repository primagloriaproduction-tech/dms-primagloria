import { z } from "zod";
import { optionalEmail, optionalText, requiredText } from "@/lib/schemas/fields";
import { PARTY_ROLES } from "../party.constants";

export const partySchema = z.object({
  name: requiredText("Nama", 200),
  address: optionalText(500),
  phone: optionalText(50),
  email: optionalEmail(150),
  taxNumber: optionalText(50), // NPWP: teks bebas (keputusan E-3)
  contactName: optionalText(150),
  notes: optionalText(1000),
  roles: z.array(z.enum(PARTY_ROLES)).min(1, "Pilih minimal satu role."), // keputusan E-5
});

export type PartyInput = z.infer<typeof partySchema>;