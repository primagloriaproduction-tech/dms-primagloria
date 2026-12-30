import { z } from "zod";

export const cancelReasonSchema = z
  .string()
  .trim()
  .min(5, "Alasan minimal 5 karakter.")
  .max(500, "Alasan maksimal 500 karakter.");