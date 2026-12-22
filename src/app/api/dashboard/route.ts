import { NextResponse } from "next/server";
import { coupleRoute, monthParam } from "@/lib/api";
import { monthRange, shiftMonth } from "@/lib/dates";
import {
  categoryAverages, expenseByCategory, inMonth, monthlySeries, percentDiff, summarizeCategories, totals,
} from "@/lib/finance";
import { prisma } from "@/lib/prisma";
import { loadSettlement } from "@/lib/settlement-data";

const RECENT_COUNT = 5;

export const GET = coupleRoute(async (req, { coupleId }) => {
  const month = monthParam(req);
  const prevMonth = shiftMonth(month, -1);

  const [history, transactions, members, settlement] = await Promise.all([
    prisma.transaction.findMany({
      where: { coupleId, date: monthRange(shiftMonth(month, -5), month) },
      select: { type: true, amount: true, date: true, categoryId: true, userId: true },
    }),
    prisma.transaction.findMany({
      where: { coupleId, date: monthRange(month) },
      include: {
        category: { select: { id: true, name: true, icon: true, color: true } },
        user: { select: { id: true, name: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    prisma.user.findMany({
      where: { coupleId },
      select: { id: true, name: true },
      orderBy: { createdAt: "asc" },
    }),
    loadSettlement(prisma, coupleId, month),
  ]);

  const current = totals(transactions);
  const prevTxs = inMonth(history, prevMonth);
  const prev = totals(prevTxs);
  const byCategory = summarizeCategories(transactions, categoryAverages(history, month));
  const top = byCategory[0];

  return NextResponse.json({
    totalIncome: current.income,
    totalExpense: current.expense,
    balance: current.balance,
    byCategory,
    byPartner: members.map((m) => {
      const { income, expense } = totals(transactions.filter((t) => t.userId === m.id));
      return { userId: m.id, name: m.name, income, expense };
    }),
    settlement,
    monthlyData: monthlySeries(history, month),
    recentTransactions: transactions.slice(0, RECENT_COUNT),
    insights: {
      expenseDiff: percentDiff(current.expense, prev.expense),
      incomeDiff: percentDiff(current.income, prev.income),
      prevMonthExpense: prev.expense,
      prevMonthIncome: prev.income,
      topCategory: top
        ? {
            name: top.name,
            icon: top.icon,
            total: top.total,
            diff: percentDiff(top.total, expenseByCategory(prevTxs)[top.categoryId] ?? 0),
          }
        : null,
    },
  });
});
