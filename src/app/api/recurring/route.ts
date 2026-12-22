import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { ApiError, coupleRoute, isPrismaError, monthParam, parseBody } from "@/lib/api";
import { monthRange, shiftMonth } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { pendingRecurring, sameDayIn } from "@/lib/recurring";
import { monthSchema } from "@/lib/schemas";
import { transactionInclude } from "@/lib/transactions";

const schema = z.object({ month: monthSchema, ids: z.array(z.string().max(64)).min(1).max(100) });

async function findPending(db: Prisma.TransactionClient, coupleId: string, month: string) {
  const [previous, current] = await Promise.all([
    db.transaction.findMany({
      where: { coupleId, isRecurring: true, date: monthRange(shiftMonth(month, -1)) },
      include: transactionInclude,
      orderBy: [{ date: "asc" }, { id: "asc" }],
    }),
    db.transaction.findMany({
      where: { coupleId, date: monthRange(month) },
      select: { description: true, type: true },
    }),
  ]);
  return pendingRecurring(previous, current).map((t) => ({ ...t, date: sameDayIn(month, t.date) }));
}

export const GET = coupleRoute(async (req, { coupleId }) => {
  return NextResponse.json(await findPending(prisma, coupleId, monthParam(req)));
});

export const POST = coupleRoute(async (req, { user, coupleId }) => {
  const { month, ids } = await parseBody(req, schema);

  // A pendência é recalculada dentro da transação para dois cliques, ou os dois
  // parceiros ao mesmo tempo, não lançarem a mesma conta em dobro.
  const launch = prisma.$transaction(
    async (tx) => {
      const pending = (await findPending(tx, coupleId, month)).filter((t) => ids.includes(t.id));
      const members = await tx.user.findMany({ where: { coupleId }, select: { id: true } });
      const isMember = (id: string) => members.some((m) => m.id === id);
      const { count } = await tx.transaction.createMany({
        data: pending.map((t) => ({
          type: t.type,
          amount: t.amount,
          description: t.description,
          date: new Date(t.date),
          isRecurring: true,
          splitRatio: t.splitRatio,
          categoryId: t.categoryId,
          // Conta de quem já saiu passa para quem está lançando.
          userId: isMember(t.userId) ? t.userId : user.id,
          coupleId,
        })),
      });
      return count;
    },
    { isolationLevel: "Serializable" }
  );

  const created = await launch.catch((e) => {
    if (isPrismaError(e, "P2034")) throw new ApiError(409, "Esses lançamentos acabaram de ser feitos. Atualize a página.");
    throw e;
  });
  return NextResponse.json({ created }, { status: 201 });
});
