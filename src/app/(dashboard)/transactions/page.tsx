"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Trash2, Pencil, ArrowLeftRight, Download, Search } from "lucide-react";
import { RecurringBanner } from "@/components/transactions/recurring-banner";
import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { MonthPicker } from "@/components/ui/month-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage } from "@/lib/client";
import { formatDate, getCurrentMonth } from "@/lib/dates";
import { downloadCSV, transactionsToCSV } from "@/lib/export";
import { formatCurrency } from "@/lib/money";
import { useApi } from "@/lib/use-api";
import type { Category, TransactionWithRelations } from "@/types";

const SEARCH_DELAY_MS = 300;

interface Page {
  data: TransactionWithRelations[];
  total: number;
  hasMore: boolean;
}

export default function TransactionsPage() {
  const { toast } = useToast();
  const { data: categories = [] } = useApi<Category[]>("/api/categories");

  const [month, setMonth] = useState(getCurrentMonth);
  const [type, setType] = useState("all");
  const [categoryId, setCategoryId] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(id);
  }, [searchInput]);

  const params = new URLSearchParams({ month });
  if (type !== "all") params.set("type", type);
  if (categoryId !== "all") params.set("categoryId", categoryId);
  if (search) params.set("q", search);
  const query = params.toString();
  const isFiltered = type !== "all" || categoryId !== "all" || search !== "";

  const [list, setList] = useState<Page & { pages: number }>();
  const [error, setError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState(false);
  const latest = useRef(0);

  const load = useCallback(() => {
    const request = ++latest.current;
    return api<Page>(`/api/transactions?${query}`)
      .then((page) => {
        if (request !== latest.current) return;
        setList({ ...page, pages: 1 });
        setError("");
      })
      .catch((e) => {
        if (request === latest.current) setError(errorMessage(e));
      });
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  async function loadMore() {
    if (!list) return;
    const request = latest.current;
    setLoadingMore(true);
    try {
      const page = await api<Page>(`/api/transactions?${query}&page=${list.pages}`);
      if (request === latest.current) {
        setList((prev) => prev && { ...page, data: [...prev.data, ...page.data], pages: prev.pages + 1 });
      }
    } catch (e) {
      toast({ title: errorMessage(e), variant: "destructive" });
    } finally {
      setLoadingMore(false);
    }
  }

  async function exportCSV() {
    setExporting(true);
    try {
      const all: TransactionWithRelations[] = [];
      for (let page = 0, hasMore = true; hasMore; page++) {
        const result = await api<Page>(`/api/transactions?${query}&page=${page}`);
        all.push(...result.data);
        hasMore = result.hasMore;
      }
      downloadCSV(transactionsToCSV(all), `pairpocket-${month}.csv`);
    } catch (e) {
      toast({ title: "Não foi possível exportar", description: errorMessage(e), variant: "destructive" });
    } finally {
      setExporting(false);
    }
  }

  const [dialog, setDialog] = useState<{ open: boolean; tx?: TransactionWithRelations }>({ open: false });
  const [toDelete, setToDelete] = useState<TransactionWithRelations | null>(null);

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await api(`/api/transactions/${toDelete.id}`, { method: "DELETE" });
      toast({ title: "Transação excluída", variant: "success" });
      load();
    } catch (e) {
      toast({ title: "Não foi possível excluir", description: errorMessage(e), variant: "destructive" });
    }
    setToDelete(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Transações</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCSV} disabled={!list?.total || exporting}>
            <Download className="h-4 w-4" /> {exporting ? "Exportando..." : "Exportar CSV"}
          </Button>
          <Button className="flex-1 sm:flex-none" onClick={() => setDialog({ open: true })}>
            <Plus className="h-4 w-4" /> Nova transação
          </Button>
        </div>
      </div>

      {month === getCurrentMonth() && <RecurringBanner onLaunched={load} />}

      <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
        <MonthPicker value={month} onChange={setMonth} />
        <div className="relative lg:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar descrição"
            aria-label="Buscar por descrição"
            className="h-11 pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:flex">
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="h-11 lg:w-40" aria-label="Filtrar por tipo"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="income">Receitas</SelectItem>
              <SelectItem value="expense">Despesas</SelectItem>
            </SelectContent>
          </Select>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="h-11 lg:w-48" aria-label="Filtrar por categoria"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Categorias</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !list ? (
        <div className="flex h-32 items-center justify-center"><Spinner /></div>
      ) : (
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle>{list.total} {list.total === 1 ? "transação" : "transações"}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            {list.data.length === 0 ? (
              <EmptyState
                icon={ArrowLeftRight}
                title={isFiltered ? "Nada encontrado com esses filtros" : "Nenhuma transação neste mês"}
                description={isFiltered ? "Tente mudar a busca, o tipo ou a categoria" : "Use o botão Nova transação para começar"}
              />
            ) : (
              <ul className="space-y-2">
                {list.data.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    tx={tx}
                    onEdit={() => setDialog({ open: true, tx })}
                    onDelete={() => setToDelete(tx)}
                  />
                ))}
              </ul>
            )}
            {list.hasMore && (
              <div className="pt-4 text-center">
                <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? "Carregando..." : "Carregar mais"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <TransactionDialog
        open={dialog.open}
        transaction={dialog.tx}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Excluir transação"
        description={toDelete ? `"${toDelete.description}", de ${formatCurrency(toDelete.amount)}, será excluída. Esta ação não pode ser desfeita.` : ""}
        confirmLabel="Excluir"
      />
    </div>
  );
}

interface RowProps {
  tx: TransactionWithRelations;
  onEdit: () => void;
  onDelete: () => void;
}

const rowAction = "flex h-11 w-11 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white";

function TransactionRow({ tx, onEdit, onDelete }: RowProps) {
  const income = tx.type === "income";
  return (
    <li className={`flex items-center gap-3 rounded-xl border-l-4 py-2 pl-3 pr-1 sm:pl-4 ${income ? "border-l-green-500 bg-green-50/40" : "border-l-red-500 bg-red-50/40"}`}>
      <span className="shrink-0 text-xl" aria-hidden>{tx.category.icon}</span>
      <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-900">{tx.description}</p>
          <p className="text-xs text-gray-500">{tx.category.name} • {formatDate(tx.date)} • {tx.user.name.split(" ")[0]}</p>
          {(tx.isRecurring || tx.splitRatio !== null) && (
            <div className="mt-1 flex flex-wrap gap-1">
              {tx.isRecurring && <Badge variant="secondary">Recorrente</Badge>}
              {tx.splitRatio !== null && <Badge>{tx.splitRatio === 0.5 ? "Meio a meio" : "Dividida"}</Badge>}
            </div>
          )}
        </div>
        <span className={`whitespace-nowrap font-semibold ${income ? "text-green-700" : "text-red-600"}`}>
          {income ? "+" : "-"}{formatCurrency(tx.amount)}
        </span>
      </div>
      <div className="flex shrink-0">
        <button onClick={onEdit} aria-label={`Editar ${tx.description}`} className={`${rowAction} hover:text-indigo-600`}>
          <Pencil className="h-4 w-4" />
        </button>
        <button onClick={onDelete} aria-label={`Excluir ${tx.description}`} className={`${rowAction} hover:text-red-600`}>
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}
