"use client";

import { useState } from "react";
import { ChevronDown, Plus, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExpensePieChart, MonthlyBarChart } from "@/components/dashboard/charts";
import { FinancialInsights } from "@/components/dashboard/financial-insights";
import { HealthScoreCard, computeHealthScore } from "@/components/dashboard/health-score";
import { MoMComparison } from "@/components/dashboard/mom-comparison";
import { PartnerBreakdown } from "@/components/dashboard/partner-breakdown";
import { SettlementCard } from "@/components/dashboard/settlement-card";
import { EmptyDashboard } from "@/components/dashboard/empty-dashboard";
import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import { ErrorState } from "@/components/ui/error-state";
import { MonthPicker } from "@/components/ui/month-picker";
import { formatCurrency, formatDate, getCurrentMonth } from "@/lib/utils";
import { useApi } from "@/lib/use-api";
import type { DashboardData } from "@/types";

export default function DashboardPage() {
  const [month, setMonth] = useState(getCurrentMonth);
  const { data, error, loading, reload } = useApi<DashboardData>(`/api/dashboard?month=${month}`);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(true);

  if (error) return <ErrorState message={error} onRetry={reload} />;

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const isEmpty = data.recentTransactions.length === 0;
  const health = computeHealthScore(data.totalIncome, data.totalExpense, data.insights.expenseDiff);

  const balancePositive = data.balance >= 0;

  return (
    <div className={`space-y-6 pb-20 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Dashboard</h1>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      {/* Empty state for new users */}
      {isEmpty && (
        <EmptyDashboard onAddTransaction={() => setQuickAddOpen(true)} />
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Receitas</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(data.totalIncome)}</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Despesas</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(data.totalExpense)}</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100">
                <TrendingDown className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border-l-4 ${balancePositive ? "border-l-indigo-500" : "border-l-red-500"}`}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Saldo</p>
                <p className={`text-2xl font-bold ${balancePositive ? "text-indigo-700" : "text-red-600"}`}>
                  {formatCurrency(data.balance)}
                </p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${balancePositive ? "bg-indigo-100" : "bg-red-100"}`}>
                <Wallet className={`h-6 w-6 ${balancePositive ? "text-indigo-600" : "text-red-600"}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {data.settlement && !isEmpty && (
        <SettlementCard settlement={data.settlement} month={month} onChanged={reload} />
      )}

      {/* Analytics section — collapsible */}
      <div hidden={isEmpty}>
        <button
          onClick={() => setAnalyticsOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
          aria-expanded={analyticsOpen}
        >
          <span>Análises e gráficos</span>
          <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${analyticsOpen ? "rotate-180" : ""}`} />
        </button>

        {analyticsOpen && (
          <div className="mt-4 space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Despesas por categoria</CardTitle>
                </CardHeader>
                <CardContent>
                  <ExpensePieChart data={data.byCategory} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Últimos 6 meses</CardTitle>
                </CardHeader>
                <CardContent>
                  <MonthlyBarChart data={data.monthlyData} />
                </CardContent>
              </Card>
            </div>

            <MoMComparison
              data={{
                currentIncome: data.totalIncome,
                currentExpense: data.totalExpense,
                prevMonthIncome: data.insights.prevMonthIncome,
                prevMonthExpense: data.insights.prevMonthExpense,
                incomeDiff: data.insights.incomeDiff,
                expenseDiff: data.insights.expenseDiff,
              }}
            />

            {data.byPartner.length > 1 && (
              <PartnerBreakdown data={data.byPartner} />
            )}

            <HealthScoreCard {...health} />
          </div>
        )}
      </div>

      {/* Financial insights */}
      <FinancialInsights insights={data.insights} />

      {/* Recent transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Últimas transações</CardTitle>
        </CardHeader>
        <CardContent>
          {isEmpty ? (
            <p className="py-6 text-center text-sm text-gray-400">Nenhuma transação neste período</p>
          ) : (
            <div className="space-y-3">
              {data.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-xl">{tx.category.icon}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">{tx.description}</p>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
                        <span>{tx.category.name}</span>
                        <span>•</span>
                        <span>{formatDate(tx.date)}</span>
                        <span>•</span>
                        <span>{tx.user.name.split(" ")[0]}</span>
                      </div>
                    </div>
                  </div>
                  <Badge variant={tx.type === "income" ? "income" : "expense"} className="shrink-0">
                    {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Floating quick-add button */}
      <button
        onClick={() => setQuickAddOpen(true)}
        aria-label="Adicionar transação"
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg hover:bg-indigo-700 transition-colors md:bottom-8 md:right-8"
      >
        <Plus className="h-6 w-6" />
      </button>

      <TransactionDialog open={quickAddOpen} onOpenChange={setQuickAddOpen} onSaved={reload} />
    </div>
  );
}
