"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/server/action";
import { requireUser } from "@/server/auth/dal";
import { partySchema } from "../schemas/party.schema";
import {
  createParty,
  findSimilarParties,
  setPartyActive,
  updateParty,
  searchVendors,
  searchParties,
} from "../services/party.service";

const PARTIES_PATH = "/parties";

export async function createPartyAction(input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const party = await createParty(user.id, partySchema.parse(input));
    revalidatePath(PARTIES_PATH);
    return party;
  });
}

export async function updatePartyAction(id: string, input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    await updateParty(user.id, id, partySchema.parse(input));
    revalidatePath(PARTIES_PATH);
  });
}

export async function setPartyActiveAction(id: string, isActive: boolean) {
  return runAction(async () => {
    const user = await requireUser();
    await setPartyActive(user.id, id, isActive);
    revalidatePath(PARTIES_PATH);
  });
}

export async function findSimilarPartiesAction(name: string, excludeId?: string) {
  return runAction(async () => {
    await requireUser();
    return findSimilarParties(name, excludeId);
  });
}

export async function searchVendorsAction(query: string) {
  return runAction(async () => {
    await requireUser();
    return searchVendors(query);
  });
}

export async function searchPartiesAction(query: string) {
  return runAction(async () => {
    await requireUser();
    return searchParties(query);
  });
}