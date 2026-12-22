"use client";

import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { percentDiff } from "@/lib/finance";
import { formatCurrency } from "@/lib/utils";

interface MoMData {
  currentIncome: number;
  currentExpense: number;
  prevMonthIncome: number;
  prevMonthExpense: number;
  incomeDiff: number | null;
  expenseDiff: number | null;
}

/** Subir é bom para receita e saldo, e ruim para despesa. */
function DiffBadge({ diff, upIsGood }: { diff: number | null; upIsGood: boolean }) {
  if (diff === null) return <span className="text-xs text-gray-400">sem histórico</span>;
  if (diff === 0) return (
    <span className="flex items-center gap-0.5 text-xs text-gray-500">
      <Minus className="h-3 w-3" /> igual
    </span>
  );
  const up = diff > 0;
  return (
    <span className={`flex items-center gap-0.5 text-xs font-semibold ${up === upIsGood ? "text-green-700" : "text-red-600"}`}>
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {up ? "+" : ""}{diff}%
    </span>
  );
}

export function MoMComparison({ data }: { data: MoMData }) {
  const balanceCurrent = data.currentIncome - data.currentExpense;
  const balancePrev = data.prevMonthIncome - data.prevMonthExpense;
  const balanceDiff = percentDiff(balanceCurrent, balancePrev);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Comparativo com mês anterior</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid divide-y divide-gray-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            { label: "Receitas", current: data.currentIncome, prev: data.prevMonthIncome, diff: data.incomeDiff, upIsGood: true, color: "text-green-600" },
            { label: "Despesas", current: data.currentExpense, prev: data.prevMonthExpense, diff: data.expenseDiff, upIsGood: false, color: "text-red-600" },
            { label: "Saldo", current: balanceCurrent, prev: balancePrev, diff: balanceDiff, upIsGood: true, color: balanceCurrent >= 0 ? "text-indigo-600" : "text-red-600" },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-2 py-3 sm:flex-col sm:justify-start sm:gap-1 sm:px-4 sm:py-2 sm:text-center">
              <span className="text-xs text-gray-500">{item.label}</span>
              <span className={`text-base font-bold ${item.color}`}>{formatCurrency(item.current)}</span>
              <DiffBadge diff={item.diff} upIsGood={item.upIsGood} />
              {item.prev > 0 && (
                <span className="hidden text-[11px] text-gray-500 sm:block">ant: {formatCurrency(item.prev)}</span>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
