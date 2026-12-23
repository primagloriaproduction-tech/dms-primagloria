import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { AppError, ValidationError } from "@/server/errors";

// Aturan: jangan memanggil redirect() di dalam handler. Lakukan di client setelah hasil ok.
export async function runAction<T>(handler: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await handler() };
  } catch (error) {
    unstable_rethrow(error); // biarkan error internal Next.js (redirect, notFound) lewat

    if (error instanceof z.ZodError) {
      return {
        ok: false,
        message: "Data yang diisi belum valid.",
        fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
      };
    }
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message, fieldErrors: error.fieldErrors };
    }
    if (error instanceof AppError) {
      return { ok: false, message: error.message };
    }

    console.error("Unhandled action error:", error);
    return { ok: false, message: "Terjadi kesalahan pada server. Silakan coba lagi." };
  }
}