import { NextResponse } from "next/server";
import { authedRoute } from "@/lib/api";
import { daysInMonth, getCurrentMonth, monthRange, shiftMonth, todayISO } from "@/lib/dates";
import { isDemo } from "@/lib/demo";
import { isEmailEnabled } from "@/lib/email";
import { expenseByCategory, totals } from "@/lib/finance";
import { formatCurrency } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { pendingRecurring } from "@/lib/recurring";
import type { AppNotification } from "@/types";

const MAX_RECURRING = 3;
const BUDGET_WARNING = 0.8;

export const GET = authedRoute(async (_req, { user }) => {
  const { coupleId } = user;
  if (!coupleId) return NextResponse.json([]);

  const month = getCurrentMonth();
  const notifications: AppNotification[] = [];

  const [recurringLast, current, goal, budgets] = await Promise.all([
    prisma.transaction.findMany({
      where: { coupleId, isRecurring: true, date: monthRange(shiftMonth(month, -1)) },
      select: { id: true, description: true, type: true },
    }),
    prisma.transaction.findMany({
      where: { coupleId, date: monthRange(month) },
      select: { description: true, type: true, amount: true, date: true, categoryId: true, userId: true },
    }),
    prisma.goal.findUnique({ where: { coupleId_month: { coupleId, month } } }),
    prisma.budget.findMany({ where: { coupleId, month }, include: { category: { select: { name: true } } } }),
  ]);

  if (!user.recoveryCodeHash && !isEmailEnabled() && !isDemo(user)) {
    notifications.push({
      id: "recovery-code",
      type: "security",
      title: "Gere seu código de recuperação",
      message: "Sem ele, não há como voltar a entrar se você esquecer a senha. Fica em Configurações.",
    });
  }

  const spent = expenseByCategory(current);
  for (const { id, categoryId, limitAmount, category } of budgets) {
    const amount = spent[categoryId] ?? 0;
    if (amount > limitAmount) {
      notifications.push({
        id: `budget-over-${id}`,
        type: "overspending",
        title: `${category.name} passou do orçamento`,
        message: `Vocês gastaram ${formatCurrency(amount)} de ${formatCurrency(limitAmount)}.`,
      });
    } else if (amount >= limitAmount * BUDGET_WARNING) {
      notifications.push({
        id: `budget-near-${id}`,
        type: "overspending",
        title: `${category.name} perto do limite`,
        message: `Restam ${formatCurrency(limitAmount - amount)} do orçamento do mês.`,
      });
    }
  }

  for (const tx of pendingRecurring(recurringLast, current).slice(0, MAX_RECURRING)) {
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
