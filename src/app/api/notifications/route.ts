import { NextResponse } from "next/server";
import { authedRoute } from "@/lib/api";
import { daysInMonth, getCurrentMonth, monthRange, shiftMonth, todayISO } from "@/lib/dates";
import { totals } from "@/lib/finance";
import { prisma } from "@/lib/prisma";
import type { AppNotification } from "@/types";

const MAX_RECURRING = 3;

export const GET = authedRoute(async (_req, { user }) => {
  const { coupleId } = user;
  if (!coupleId) return NextResponse.json([]);

  const month = getCurrentMonth();
  const notifications: AppNotification[] = [];

  const [recurringLast, current, goal] = await Promise.all([
    prisma.transaction.findMany({
      where: { coupleId, isRecurring: true, date: monthRange(shiftMonth(month, -1)) },
      select: { id: true, description: true, type: true },
    }),
    prisma.transaction.findMany({
      where: { coupleId, date: monthRange(month) },
      select: { description: true, type: true, amount: true },
    }),
    prisma.goal.findUnique({ where: { coupleId_month: { coupleId, month } } }),
  ]);

  const launched = new Set(current.map((t) => t.description.toLowerCase()));
  for (const tx of recurringLast.filter((t) => !launched.has(t.description.toLowerCase())).slice(0, MAX_RECURRING)) {
    notifications.push({
      id: `recurring-${month}-${tx.id}`,
      type: "recurring",
      title: tx.type === "income" ? "Receita recorrente pendente" : "Despesa recorrente pendente",
      message: `"${tx.description}" ainda não foi lançada neste mês.`,
    });
  }

  if (goal) {
    const progress = (totals(current).balance / goal.targetAmount) * 100;
    const monthProgress = Number(todayISO().slice(8)) / daysInMonth(month);

    if (progress >= 100) {
      notifications.push({
        id: `goal-achieved-${month}`,
        type: "goal",
        title: "Meta atingida!",
        message: "Parabéns! Vocês atingiram a meta de economia deste mês.",
      });
    } else if (monthProgress > 0.5 && progress < 30) {
      notifications.push({
        id: `goal-warning-${month}`,
        type: "goal",
        title: "Meta em risco",
        message:
          progress < 0
            ? "O saldo do mês está negativo. Vale revisar os gastos para não perder a meta."
            : `Vocês estão em ${progress.toFixed(0)}% da meta de economia. Ainda dá tempo!`,
      });
    }
  }

  return NextResponse.json(notifications);
});
