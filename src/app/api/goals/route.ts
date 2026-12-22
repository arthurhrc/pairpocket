import { NextResponse } from "next/server";
import { z } from "zod";
import { coupleRoute, monthParam, parseBody } from "@/lib/api";
import { monthRange, shiftMonth } from "@/lib/dates";
import { savingsForecast } from "@/lib/finance";
import { prisma } from "@/lib/prisma";
import { amountSchema, monthSchema } from "@/lib/schemas";
import { sanitizeString } from "@/lib/sanitize";

const schema = z.object({
  targetAmount: amountSchema,
  month: monthSchema,
  name: z.string().max(100).transform(sanitizeString).nullish(),
  targetDate: monthSchema.nullish(),
});

export const GET = coupleRoute(async (req, { coupleId }) => {
  const month = monthParam(req);
  const [goal, history] = await Promise.all([
    prisma.goal.findUnique({ where: { coupleId_month: { coupleId, month } } }),
    prisma.transaction.findMany({
      where: { coupleId, date: monthRange(shiftMonth(month, -3), shiftMonth(month, -1)) },
      select: { type: true, amount: true, date: true, categoryId: true, userId: true },
    }),
  ]);
  return NextResponse.json({ goal, forecast: savingsForecast(history, month) });
});

export const POST = coupleRoute(async (req, { coupleId }) => {
  const { month, targetAmount, name, targetDate } = await parseBody(req, schema);
  const data = { targetAmount, name: name || null, targetDate: targetDate ?? null };

  const goal = await prisma.goal.upsert({
    where: { coupleId_month: { coupleId, month } },
    update: data,
    create: { ...data, month, coupleId },
  });
  return NextResponse.json(goal);
});
