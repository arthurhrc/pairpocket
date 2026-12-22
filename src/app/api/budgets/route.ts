import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, coupleRoute, monthParam, parseBody } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { amountSchema, monthSchema } from "@/lib/schemas";

const schema = z.object({
  categoryId: z.string().min(1),
  month: monthSchema,
  limitAmount: amountSchema,
});

export const GET = coupleRoute(async (req, { coupleId }) => {
  const budgets = await prisma.budget.findMany({
    where: { coupleId, month: monthParam(req) },
    include: { category: true },
  });
  return NextResponse.json(budgets);
});

export const POST = coupleRoute(async (req, { coupleId }) => {
  const { categoryId, month, limitAmount } = await parseBody(req, schema);

  const category = await prisma.category.findFirst({ where: { id: categoryId, coupleId } });
  if (!category) throw new ApiError(400, "Categoria inválida");

  const budget = await prisma.budget.upsert({
    where: { coupleId_categoryId_month: { coupleId, categoryId, month } },
    update: { limitAmount },
    create: { coupleId, categoryId, month, limitAmount },
    include: { category: true },
  });
  return NextResponse.json(budget);
});
