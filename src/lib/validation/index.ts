import { z } from "zod";

/** Wraps a Zod parse and returns { data } or { error } — never throws */
export function safeValidate<T>(
  schema: z.ZodSchema<T>,
  input: unknown
): { data: T; error: null } | { data: null; error: z.ZodError } {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data, error: null };
  return { data: null, error: result.error };
}

/** Common reusable schemas */
export const uuidSchema = z.string().uuid();
export const isoDateSchema = z.coerce.date();
export const countryCodeSchema = z.string().length(2).toUpperCase();
