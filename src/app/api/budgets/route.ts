import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, coupleRoute, monthParam, parseBody } from "@/lib/api";
import { monthRange } from "@/lib/dates";
import { expenseByCategory } from "@/lib/finance";
import { prisma } from "@/lib/prisma";
import { amountSchema, monthSchema } from "@/lib/schemas";

const schema = z.object({
  categoryId: z.string().min(1).max(64),
  month: monthSchema,
  limitAmount: amountSchema,
});

export const GET = coupleRoute(async (req, { coupleId }) => {
  const month = monthParam(req);
  const [budgets, transactions] = await Promise.all([
    prisma.budget.findMany({ where: { coupleId, month }, select: { id: true, categoryId: true, limitAmount: true } }),
    prisma.transaction.findMany({
      where: { coupleId, type: "expense", date: monthRange(month) },
      select: { type: true, amount: true, date: true, categoryId: true, userId: true },
    }),
  ]);
  return NextResponse.json({ budgets, spent: expenseByCategory(transactions) });
});

export const POST = coupleRoute(async (req, { coupleId }) => {
  const { categoryId, month, limitAmount } = await parseBody(req, schema);

  const category = await prisma.category.findFirst({ where: { id: categoryId, coupleId } });
  if (!category) throw new ApiError(400, "Categoria inválida");

  const budget = await prisma.budget.upsert({
    where: { coupleId_categoryId_month: { coupleId, categoryId, month } },
    update: { limitAmount },
    create: { coupleId, categoryId, month, limitAmount },
  });
  return NextResponse.json(budget);
});
