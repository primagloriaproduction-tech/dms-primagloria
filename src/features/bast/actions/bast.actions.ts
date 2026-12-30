"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runAction } from "@/server/action";
import { requireUser } from "@/server/auth/dal";
import { bastDraftSchema } from "../schemas/bast-draft.schema";
import { createBastDraft, deleteBastDraft, updateBastDraft } from "../services/bast-draft.service";

const BAST_LIST_PATH = "/bast";

const versionSchema = z.number().int().positive();

export async function createBastDraftAction(input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const bast = await createBastDraft(user.id, bastDraftSchema.parse(input));
    revalidatePath(BAST_LIST_PATH);
    return bast;
  });
}

export async function updateBastDraftAction(id: string, expectedVersion: number, input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await updateBastDraft(
      user.id,
      id,
      versionSchema.parse(expectedVersion),
      bastDraftSchema.parse(input),
    );
    revalidatePath(BAST_LIST_PATH);
    return result;
  });
}

export async function deleteBastDraftAction(id: string) {
  return runAction(async () => {
    const user = await requireUser();
    await deleteBastDraft(user.id, id);
    revalidatePath(BAST_LIST_PATH);
  });
}

import { issueBast, retryIssueBast } from "../services/bast-issue.service";
import { cancelReasonSchema } from "@/features/documents/cancellation/cancel-reason";
import { cancelBast } from "../services/bast-cancel.service";
import { createBastReplacement } from "../services/bast-replacement.service";

export async function issueBastDraftAction(id: string, expectedVersion: number) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await issueBast(user.id, id, versionSchema.parse(expectedVersion));
    revalidatePath(BAST_LIST_PATH);
    revalidatePath(`${BAST_LIST_PATH}/${id}`);
    return result;
  });
}

export async function retryIssueBastAction(id: string) {
  return runAction(async () => {
    const user = await requireUser();
    const result = await retryIssueBast(user.id, id);
    revalidatePath(BAST_LIST_PATH);
    revalidatePath(`${BAST_LIST_PATH}/${id}`);
    return result;
  });
}

export async function cancelBastAction(id: string, reason: string) {
  return runAction(async () => {
    const user = await requireUser();
    await cancelBast(user.id, id, cancelReasonSchema.parse(reason));
    revalidatePath(BAST_LIST_PATH);
    revalidatePath(`${BAST_LIST_PATH}/${id}`);
  });
}

export async function createBastReplacementAction(sourceId: string) {
  return runAction(async () => {
    const user = await requireUser();
    const draft = await createBastReplacement(user.id, sourceId);
    revalidatePath(BAST_LIST_PATH);
    revalidatePath(`${BAST_LIST_PATH}/${sourceId}`);
    return draft;
  });
}