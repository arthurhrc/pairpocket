"use client";

import { useState } from "react";
import { Copy, PiggyBank } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MonthPicker } from "@/components/ui/month-picker";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toaster";
import { isIncomeCategory } from "@/lib/categories";
import { api, errorMessage } from "@/lib/client";
import { getCurrentMonth, getMonthLabel } from "@/lib/dates";
import { amountToInput, formatCurrency, parseAmount, sumCents } from "@/lib/money";
import { useApi } from "@/lib/use-api";
import type { Budget, Category } from "@/types";

interface Row {
  category: Category;
  budget?: Budget;
  spent: number;
}

export default function BudgetsPage() {
  const { toast } = useToast();
  const [month, setMonth] = useState(getCurrentMonth);
  const [editing, setEditing] = useState<Row | null>(null);
  const [copying, setCopying] = useState(false);
  const categories = useApi<Category[]>("/api/categories");
  const budgets = useApi<{ budgets: Budget[]; spent: Record<string, number> }>(`/api/budgets?month=${month}`);

  const error = categories.error ?? budgets.error;
  const loading = budgets.loading || categories.loading;

  const rows: Row[] = (categories.data ?? []).map((category) => ({
    category,
    budget: budgets.data?.budgets.find((b) => b.categoryId === category.id),
    spent: budgets.data?.spent[category.id] ?? 0,
  }));
  const planned = rows
    .filter((r) => r.budget)
    .sort((a, b) => b.spent / b.budget!.limitAmount - a.spent / a.budget!.limitAmount);
  const unplanned = rows.filter((r) => !r.budget && !isIncomeCategory(r.category)).sort((a, b) => b.spent - a.spent);

  const totalLimit = sumCents(planned.map((r) => r.budget!.limitAmount));
  const totalSpent = sumCents(planned.map((r) => r.spent));

  async function copyPrevious() {
    setCopying(true);
    try {
      await api("/api/budgets/copy", { method: "POST", body: { month } });
      toast({ title: "Orçamentos copiados!", variant: "success" });
      budgets.reload();
    } catch (e) {
      toast({ title: errorMessage(e), variant: "destructive" });
    } finally {
      setCopying(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orçamentos</h1>
          <p className="text-sm text-gray-500">Quanto vocês querem gastar em cada categoria</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => { categories.reload(); budgets.reload(); }} />
      ) : !categories.data || !budgets.data ? (
        <div className="flex h-64 items-center justify-center"><Spinner /></div>
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <Card>
            <CardContent className="p-5">
              {planned.length === 0 ? (
                <div className="text-center">
                  <EmptyState icon={PiggyBank} title={`Nenhum orçamento em ${getMonthLabel(month)}`} description="Escolham uma categoria abaixo ou copiem os limites do mês anterior" />
                  <Button variant="outline" onClick={copyPrevious} disabled={copying || loading}>
                    <Copy className="h-4 w-4" /> Copiar do mês anterior
                  </Button>
                </div>
              ) : (
                <BudgetBar label="Total orçado" spent={totalSpent} limit={totalLimit} />
              )}
            </CardContent>
          </Card>

          {planned.length > 0 && (
            <ul className="space-y-3">
              {planned.map((row) => (
                <li key={row.category.id}>
                  <button
                    onClick={() => setEditing(row)}
                    disabled={loading}
                    aria-label={`Editar orçamento de ${row.category.name}`}
                    className="w-full rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <BudgetBar label={`${row.category.icon} ${row.category.name}`} spent={row.spent} limit={row.budget!.limitAmount} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {unplanned.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-gray-600">Sem limite definido</h2>
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                {unplanned.map((row) => (
                  <li key={row.category.id} className="flex items-center gap-3 py-2 pl-4 pr-2">
                    <span className="text-xl" aria-hidden>{row.category.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{row.category.name}</p>
                      <p className="text-xs text-gray-500">{row.spent > 0 ? `${formatCurrency(row.spent)} no mês` : "Sem gastos no mês"}</p>
                    </div>
                    <Button variant="ghost" className="h-11 text-indigo-700" onClick={() => setEditing(row)} disabled={loading} aria-label={`Definir limite para ${row.category.name}`}>
                      Definir
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-sm" aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{editing?.category.icon} {editing?.category.name}</DialogTitle></DialogHeader>
          {editing && <BudgetForm row={editing} month={month} onSaved={() => { setEditing(null); budgets.reload(); }} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BudgetBar({ label, spent, limit }: { label: string; spent: number; limit: number }) {
  const percent = (spent / limit) * 100;
  const left = sumCents([limit, -spent]);
  const color = percent > 100 ? "bg-red-500" : percent >= 80 ? "bg-amber-500" : "bg-green-500";
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-medium text-gray-900">{label}</span>
        <span className="text-sm text-gray-600">
          <span className="font-semibold text-gray-900">{formatCurrency(spent)}</span> de {formatCurrency(limit)}
        </span>
      </div>
      <Progress value={Math.min(100, percent)} indicatorClassName={color} aria-label={`${label}: ${Math.round(percent)}% usado`} />
      <p className={`text-xs ${left < 0 ? "font-semibold text-red-600" : "text-gray-500"}`}>
        {left < 0 ? `${formatCurrency(-left)} acima do limite` : `Restam ${formatCurrency(left)}`}
      </p>
    </div>
  );
}

function BudgetForm({ row, month, onSaved }: { row: Row; month: string; onSaved: () => void }) {
  const { toast } = useToast();
  const [amount, setAmount] = useState(row.budget ? amountToInput(row.budget.limitAmount) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function run(action: () => Promise<unknown>, message: string) {
    setSaving(true);
    setError("");
    try {
      await action();
      toast({ title: message, variant: "success" });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const limitAmount = parseAmount(amount);
    if (!(limitAmount > 0)) return setError("Informe um valor maior que zero");
    run(() => api("/api/budgets", { method: "POST", body: { month, categoryId: row.category.id, limitAmount } }), "Orçamento salvo!");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="budget-amount">Limite em {getMonthLabel(month)} (R$)</Label>
        <Input id="budget-amount" inputMode="decimal" autoComplete="off" placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        <p className="text-xs text-gray-500">Já gastaram {formatCurrency(row.spent)} no mês.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-3">
        {row.budget && (
          <Button variant="outline" disabled={saving} type="button" onClick={() => run(() => api(`/api/budgets/${row.budget!.id}`, { method: "DELETE" }), "Limite removido")}>
            Remover
          </Button>
        )}
        <Button type="submit" className="flex-1" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
      </div>
    </form>
  );
}
