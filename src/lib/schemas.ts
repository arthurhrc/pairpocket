import { z } from "zod";
import { isValidISODate, MONTH_RE } from "./dates";
import { MAX_CENTS } from "./money";
import { sanitizeString } from "./sanitize";

const text = (min: number, max: number) =>
  z.string().max(max).transform(sanitizeString).pipe(z.string().min(min));

/** Centavos inteiros. Fração é erro de quem chamou, não algo para arredondar em silêncio. */
export const amountSchema = z.number().int().positive().max(MAX_CENTS);
export const monthSchema = z.string().regex(MONTH_RE);
export const nameSchema = text(2, 100);
export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const passwordSchema = z.string().min(6).max(128);

export const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: amountSchema,
  description: text(2, 200),
  date: z.string().refine(isValidISODate),
  categoryId: z.string().min(1).max(64),
  isRecurring: z.boolean().optional(),
  paidBy: z.string().min(1).max(64).optional(),
  splitRatio: z.number().min(0).max(1).nullable().optional(),
});

export const categorySchema = z.object({
  name: text(1, 50),
  icon: z.string().min(1).max(8),
  type: z.enum(["income", "expense"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
