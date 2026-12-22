import type { Prisma } from "@prisma/client";
import { monthRange } from "./dates";
import { settle } from "./settlement";

/** Situação do acerto no mês, já descontando o que foi pago. */
export async function loadSettlement(db: Prisma.TransactionClient, coupleId: string, month: string) {
  const [transactions, members, payments] = await Promise.all([
    db.transaction.findMany({
      where: { coupleId, type: "expense", splitRatio: { not: null }, date: monthRange(month) },
      select: { type: true, amount: true, userId: true, splitRatio: true },
    }),
    db.user.findMany({ where: { coupleId }, select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
    db.settlementPayment.findMany({ where: { coupleId, month }, orderBy: { createdAt: "asc" } }),
  ]);
  return settle(transactions, members, payments);
}
