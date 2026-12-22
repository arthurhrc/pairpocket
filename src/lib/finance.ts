import { getShortMonthLabel, monthOf, shiftMonth } from "./dates";
import { sumCents } from "./money";
import type { CategorySummary, MonthlyData, SavingsForecast } from "@/types";

export interface FinanceTx {
  type: string;
  amount: number;
  date: Date | string;
  categoryId: string;
  userId: string;
}

const OVERSPENDING_THRESHOLD = 1.2;

export function totals(txs: Pick<FinanceTx, "type" | "amount">[]) {
  const income = sumCents(txs.filter((t) => t.type === "income").map((t) => t.amount));
  const expense = sumCents(txs.filter((t) => t.type === "expense").map((t) => t.amount));
  return { income, expense, balance: sumCents([income, -expense]) };
}

export function inMonth<T extends Pick<FinanceTx, "date">>(txs: T[], month: string): T[] {
  return txs.filter((t) => monthOf(t.date) === month);
}

export function expenseByCategory(txs: FinanceTx[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const tx of txs) {
    if (tx.type !== "expense") continue;
    result[tx.categoryId] = sumCents([result[tx.categoryId] ?? 0, tx.amount]);
  }
  return result;
}

export function percentDiff(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Média mensal por categoria, em centavos, nos 3 meses anteriores, contando só os meses que têm lançamentos. */
export function categoryAverages(txs: FinanceTx[], month: string): Record<string, number> {
  const previous = [1, 2, 3].map((i) => inMonth(txs, shiftMonth(month, -i))).filter((m) => m.length > 0);
  if (previous.length === 0) return {};
  const byCategory = expenseByCategory(previous.flat());
  return Object.fromEntries(Object.entries(byCategory).map(([id, total]) => [id, Math.round(total / previous.length)]));
}

export function summarizeCategories(
  txs: (FinanceTx & { category: { name: string; icon: string; color: string } })[],
  averages: Record<string, number>
): CategorySummary[] {
  const byCategory = expenseByCategory(txs);
  const total = sumCents(Object.values(byCategory));
  const info = new Map(txs.map((t) => [t.categoryId, t.category]));

  return Object.entries(byCategory)
    .map(([categoryId, amount]) => {
      const { name, icon, color } = info.get(categoryId)!;
      const monthlyAvg = averages[categoryId] ?? 0;
      return {
        categoryId,
        name,
        icon,
        color,
        total: amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
        monthlyAvg,
        isOverspending: monthlyAvg > 0 && amount > monthlyAvg * OVERSPENDING_THRESHOLD,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function monthlySeries(txs: FinanceTx[], lastMonth: string, count = 6): MonthlyData[] {
  return Array.from({ length: count }, (_, i) => {
    const month = shiftMonth(lastMonth, i - count + 1);
    const { income, expense } = totals(inMonth(txs, month));
    return { month, label: getShortMonthLabel(month), income, expense };
  });
}

/** Média de economia dos 3 meses anteriores a `month`, incluindo meses que fecharam no vermelho. */
export function savingsForecast(txs: FinanceTx[], month: string): SavingsForecast {
  const savings = [3, 2, 1]
    .map((i) => inMonth(txs, shiftMonth(month, -i)))
    .filter((m) => m.length > 0)
    .map((m) => totals(m).balance);
  if (savings.length === 0) return { avgMonthlySaving: 0, trend: "neutral" };

  const avgMonthlySaving = Math.round(sumCents(savings) / savings.length);
  let trend: SavingsForecast["trend"] = "neutral";
  if (savings.length >= 2) {
    const last = savings[savings.length - 1];
    const prev = savings[savings.length - 2];
    const margin = Math.abs(prev) * 0.05;
    if (last > prev + margin) trend = "up";
    else if (last < prev - margin) trend = "down";
  }
  return { avgMonthlySaving, trend };
}
