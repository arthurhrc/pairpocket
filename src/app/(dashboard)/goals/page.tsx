"use client";

import { useState } from "react";
import { CalendarClock, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MonthPicker } from "@/components/ui/month-picker";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage } from "@/lib/client";
import { getCurrentMonth, getMonthLabel, MONTH_RE, monthsUntil } from "@/lib/dates";
import { amountToInput, formatCurrency, parseAmount } from "@/lib/money";
import { useApi } from "@/lib/use-api";
import type { DashboardData, Goal, SavingsForecast } from "@/types";

function getMotivation(progress: number) {
  if (progress < 0) return { emoji: "⚠️", text: "Saldo negativo no mês. Hora de revisar os gastos!" };
  if (progress >= 100) return { emoji: "🎉", text: "Meta atingida! Parabéns, vocês arrasaram!" };
  if (progress >= 80) return { emoji: "🏆", text: "Quase lá! Estão indo muito bem juntos!" };
  if (progress >= 50) return { emoji: "💪", text: "Passaram da metade do caminho. Continuem assim!" };
  if (progress >= 30) return { emoji: "🌱", text: "Bom começo! Todo pouquinho conta." };
  return { emoji: "🚀", text: "Hora de começar! Cada real guardado é um passo a mais." };
}

function deadlineText(month: string, targetDate: string): string {
  const left = monthsUntil(month, targetDate);
  if (left > 0) return `${left} ${left === 1 ? "mês" : "meses"} até o prazo, em ${getMonthLabel(targetDate)}`;
  if (left === 0) return "Este é o mês do prazo";
  return `O prazo era ${getMonthLabel(targetDate)}`;
}

export default function GoalsPage() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [dialogOpen, setDialogOpen] = useState(false);
  const summary = useApi<DashboardData>(`/api/dashboard?month=${month}`);
  const goals = useApi<{ goal: Goal | null; forecast: SavingsForecast }>(`/api/goals?month=${month}`);

  const error = summary.error ?? goals.error;
  const goal = goals.data?.goal ?? null;
  const loading = summary.loading || goals.loading;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Metas</h1>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => { summary.reload(); goals.reload(); }} />
      ) : !summary.data || !goals.data ? (
        <div className="flex h-64 items-center justify-center"><Spinner /></div>
      ) : (
        <Card className={`transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="min-w-0 break-words leading-snug">{goal?.name || "Meta de economia do mês"}</CardTitle>
              <Button variant="outline" className="shrink-0" onClick={() => setDialogOpen(true)} disabled={loading}>
                <Target className="h-4 w-4" /> {goal ? "Alterar meta" : "Definir meta"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {goal ? (
              <GoalProgress goal={goal} month={month} summary={summary.data} forecast={goals.data.forecast} />
            ) : (
              <EmptyState icon={Target} title="Nenhuma meta definida" description={`Definam quanto querem guardar em ${getMonthLabel(month)}`} />
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader><DialogTitle>Meta de {getMonthLabel(month)}</DialogTitle></DialogHeader>
          <GoalForm goal={goal} month={month} onSaved={() => { setDialogOpen(false); goals.reload(); }} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface GoalProgressProps {
  goal: Goal;
  month: string;
  summary: DashboardData;
  forecast: SavingsForecast;
}

function GoalProgress({ goal, month, summary, forecast }: GoalProgressProps) {
  const savings = summary.balance;
  const progress = (savings / goal.targetAmount) * 100;
  const shown = Math.min(100, Math.max(0, progress));
  const motivation = getMotivation(progress);
  const gap = goal.targetAmount - forecast.avgMonthlySaving;

  return (
    <div className="space-y-6">
      <div className="py-4 text-center">
        <p className="mb-2 text-4xl" aria-hidden>{motivation.emoji}</p>
        <p className="text-gray-600">{motivation.text}</p>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between gap-4 text-sm">
          <span className="text-gray-600">Economizado</span>
          <span className="text-right font-semibold text-gray-900">{formatCurrency(savings)} de {formatCurrency(goal.targetAmount)}</span>
        </div>
        <Progress
          value={shown}
          aria-label="Progresso da meta"
          indicatorClassName={shown >= 100 ? "bg-green-500" : shown >= 50 ? "bg-indigo-500" : "bg-amber-500"}
        />
        <p className="text-right text-xs text-gray-500">{Math.floor(shown)}%</p>
      </div>
      {goal.targetDate && (
        <p className="flex items-center gap-2 text-sm font-medium text-indigo-700">
          <CalendarClock className="h-4 w-4 shrink-0" /> {deadlineText(month, goal.targetDate)}
        </p>
      )}
      {forecast.avgMonthlySaving > 0 && (
        <p className="rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
          Nos últimos meses vocês economizaram em média{" "}
          <span className="font-semibold">{formatCurrency(forecast.avgMonthlySaving)}/mês</span>
          {forecast.trend === "up" && ", e o valor está subindo"}
          {forecast.trend === "down" && ", mas o valor está caindo"}.{" "}
          {gap <= 0
            ? "Nesse ritmo, a meta está ao alcance!"
            : `Para atingir a meta, é preciso guardar ${formatCurrency(gap)} a mais por mês.`}
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-3 sm:gap-4">
        {[
          { label: "Receitas", value: summary.totalIncome, bg: "bg-green-50", color: "text-green-700" },
          { label: "Despesas", value: summary.totalExpense, bg: "bg-red-50", color: "text-red-600" },
          { label: "Falta", value: Math.max(0, goal.targetAmount - savings), bg: "bg-indigo-50", color: "text-indigo-700" },
        ].map((item) => (
          <div key={item.label} className={`flex items-center justify-between rounded-xl p-3 sm:block sm:text-center ${item.bg}`}>
            <p className="text-xs text-gray-600">{item.label}</p>
            <p className={`text-sm font-bold sm:mt-1 ${item.color}`}>{formatCurrency(item.value)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function GoalForm({ goal, month, onSaved }: { goal: Goal | null; month: string; onSaved: () => void }) {
  const { toast } = useToast();
  const [name, setName] = useState(goal?.name ?? "");
  const [amount, setAmount] = useState(goal ? amountToInput(goal.targetAmount) : "");
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetAmount = parseAmount(amount);
    if (!(targetAmount > 0)) return setError("Informe um valor maior que zero");
    // Navegadores sem seletor de mês deixam digitar texto livre.
    if (targetDate && !MONTH_RE.test(targetDate)) return setError("Informe o prazo no formato AAAA-MM");
    setSaving(true);
    setError("");
    try {
      await api("/api/goals", {
        method: "POST",
        body: { month, targetAmount, name: name.trim() || null, targetDate: targetDate || null },
      });
      toast({ title: "Meta salva!", variant: "success" });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="goal-amount">Quanto querem guardar (R$)</Label>
        <Input id="goal-amount" inputMode="decimal" autoComplete="off" placeholder="1.000,00" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="goal-name">Nome (opcional)</Label>
        <Input id="goal-name" maxLength={100} placeholder="Ex: Viagem para a Europa" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="goal-target-date">Prazo (opcional)</Label>
        <Input id="goal-target-date" type="month" placeholder="AAAA-MM" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <Button type="submit" className="w-full" disabled={saving}>{saving ? "Salvando..." : "Salvar meta"}</Button>
    </form>
  );
}
