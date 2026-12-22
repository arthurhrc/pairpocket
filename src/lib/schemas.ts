import { z } from "zod";
import { isValidISODate, MONTH_RE } from "./dates";
import { roundCents } from "./money";
import { sanitizeString } from "./sanitize";

const text = (min: number, max: number) =>
  z.string().max(max).transform(sanitizeString).pipe(z.string().min(min));

export const amountSchema = z.number().max(999_999_999).transform(roundCents).pipe(z.number().positive());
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
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
