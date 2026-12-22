import { NextResponse } from "next/server";
import { ApiError, coupleRoute, isPrismaError, parseBody } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/schemas";
import { assertMember, transactionInclude } from "@/lib/transactions";

type Params = { id: string };

function notFound(e: unknown): never {
  if (isPrismaError(e, "P2025")) throw new ApiError(404, "Transação não encontrada");
  throw e;
}

export const PATCH = coupleRoute<Params>(async (req, { coupleId, params: { id } }) => {
  const { date, paidBy, ...data } = await parseBody(req, transactionSchema.partial());

  if (data.categoryId) {
    const category = await prisma.category.findFirst({ where: { id: data.categoryId, coupleId } });
    if (!category) throw new ApiError(400, "Categoria inválida");
  }

  if (paidBy) await assertMember(coupleId, paidBy);

  const updated = await prisma.transaction
    .update({
      where: { id, coupleId },
      data: {
        ...data,
        ...(date && { date: new Date(date) }),
        ...(paidBy && { userId: paidBy }),
        ...(data.type === "income" && { splitRatio: null }),
      },
      include: transactionInclude,
    })
    .catch(notFound);
  return NextResponse.json(updated);
});

export const DELETE = coupleRoute<Params>(async (_req, { coupleId, params: { id } }) => {
  await prisma.transaction.delete({ where: { id, coupleId } }).catch(notFound);
  return NextResponse.json({ ok: true });
});
