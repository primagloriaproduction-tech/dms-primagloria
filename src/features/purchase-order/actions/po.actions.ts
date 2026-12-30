"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runAction } from "@/server/action";
import { requireUser } from "@/server/auth/dal";
import { poDraftSchema } from "../schemas/po-draft.schema";
import { createPoDraft, deletePoDraft, updatePoDraft } from "../services/po-draft.service";
import { issuePo, retryIssuePo } from "../services/po-issue.service";
import { cancelReasonSchema } from "@/features/documents/cancellation/cancel-reason";
import { cancelPo } from "../services/po-cancel.service";
import { createPoReplacement } from "../services/po-replacement.service";

const PO_LIST_PATH = "/purchase-orders";

const versionSchema = z.number().int().positive();

export async function createPoDraftAction(input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const po = await createPoDraft(user.id, poDraftSchema.parse(input));
    revalidatePath(PO_LIST_PATH);
    return po;
  });
}

export async function updatePoDraftAction(id: string, expectedVersion: number, input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await updatePoDraft(
      user.id,
      id,
      versionSchema.parse(expectedVersion),
      poDraftSchema.parse(input),
    );
    revalidatePath(PO_LIST_PATH);
    return result;
  });
}

export async function deletePoDraftAction(id: string) {
  return runAction(async () => {
    const user = await requireUser();
    await deletePoDraft(user.id, id);
    revalidatePath(PO_LIST_PATH);
  });
}

export async function issuePoAction(id: string, expectedVersion: number) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await issuePo(user.id, id, versionSchema.parse(expectedVersion));
    revalidatePath(PO_LIST_PATH);
    revalidatePath(`${PO_LIST_PATH}/${id}`);
    return result;
  });
}

export async function retryIssuePoAction(id: string) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await retryIssuePo(user.id, id);
    revalidatePath(PO_LIST_PATH);
    revalidatePath(`${PO_LIST_PATH}/${id}`);
    return result;
  });
}

export async function cancelPoAction(id: string, reason: string) {
  return runAction(async () => {
    const user = await requireUser();
    await cancelPo(user.id, id, cancelReasonSchema.parse(reason));
    revalidatePath(PO_LIST_PATH);
    revalidatePath(`${PO_LIST_PATH}/${id}`);
  });
}

export async function createPoReplacementAction(sourceId: string) {
  return runAction(async () => {
    const user = await requireUser();
    const draft = await createPoReplacement(user.id, sourceId);
    revalidatePath(PO_LIST_PATH);
    revalidatePath(`${PO_LIST_PATH}/${sourceId}`);
    return draft;
  });
}