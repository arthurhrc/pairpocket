import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, coupleRoute, parseBody } from "@/lib/api";
import { shiftMonth } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { monthSchema } from "@/lib/schemas";

const schema = z.object({ month: monthSchema });

/** Copia os limites do mês anterior, sem mexer nos que já existem no mês de destino. */
export const POST = coupleRoute(async (req, { coupleId }) => {
  const { month } = await parseBody(req, schema);
  const previous = await prisma.budget.findMany({ where: { coupleId, month: shiftMonth(month, -1) } });
  if (previous.length === 0) throw new ApiError(404, "O mês anterior não tem orçamentos");

  const { count } = await prisma.budget.createMany({
    data: previous.map(({ categoryId, limitAmount }) => ({ coupleId, categoryId, limitAmount, month })),
    skipDuplicates: true,
  });
  return NextResponse.json({ created: count }, { status: 201 });
});
