"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/server/action";
import { requireUser } from "@/server/auth/dal";
import {
  letterheadSettingsSchema,
  letterheadUploadSchema,
} from "../schemas/letterhead.schema";
import {
  deleteLetterhead,
  setLetterheadActive,
  setLetterheadDefault,
  updateLetterheadSettings,
  uploadLetterhead,
} from "../services/letterhead.service";

const LETTERHEADS_PATH = "/settings/letterheads";

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Dipakai halaman Pengaturan (scope LIBRARY) dan form BAST (scope DOCUMENT_ONLY atau LIBRARY). */
export async function uploadLetterheadAction(formData: FormData) {
  return runAction(async () => {
    const user = await requireUser();

    const input = letterheadUploadSchema.parse({
      name: readText(formData, "name"),
      scope: readText(formData, "scope") || "LIBRARY",
      makeDefault: readText(formData, "makeDefault") === "true",
    });
    const file = formData.get("file");

    const letterhead = await uploadLetterhead(user.id, file instanceof File ? file : null, input);
    revalidatePath(LETTERHEADS_PATH);
    return letterhead;
  });
}

export async function updateLetterheadAction(id: string, input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const letterhead = await updateLetterheadSettings(user.id, id, letterheadSettingsSchema.parse(input));
    revalidatePath(LETTERHEADS_PATH);
    return letterhead;
  });
}

export async function setLetterheadActiveAction(id: string, isActive: boolean) {
  return runAction(async () => {
    const user = await requireUser();
    await setLetterheadActive(user.id, id, isActive);
    revalidatePath(LETTERHEADS_PATH);
  });
}

export async function setLetterheadDefaultAction(id: string, makeDefault: boolean) {
  return runAction(async () => {
    const user = await requireUser();
    await setLetterheadDefault(user.id, id, makeDefault);
    revalidatePath(LETTERHEADS_PATH);
  });
}

export async function deleteLetterheadAction(id: string) {
  return runAction(async () => {
    const user = await requireUser();
    await deleteLetterhead(user.id, id);
    revalidatePath(LETTERHEADS_PATH);
  });
}