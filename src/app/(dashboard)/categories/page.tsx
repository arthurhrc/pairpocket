"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { CategoryDialog } from "@/components/categories/category-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorState } from "@/components/ui/error-state";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toaster";
import { isIncomeCategory } from "@/lib/categories";
import { api, errorMessage } from "@/lib/client";
import { useApi } from "@/lib/use-api";
import type { Category } from "@/types";

type CategoryWithUsage = Category & { transactionCount: number };

const action = "flex h-11 w-11 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100";

export default function CategoriesPage() {
  const { toast } = useToast();
  const { data: categories, error, reload } = useApi<CategoryWithUsage[]>("/api/categories");
  const [dialog, setDialog] = useState<{ open: boolean; category?: Category }>({ open: false });
  const [toDelete, setToDelete] = useState<CategoryWithUsage | null>(null);
  const [moveTo, setMoveTo] = useState("");

  function askDelete(category: CategoryWithUsage) {
    setMoveTo("");
    setToDelete(category);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await api(`/api/categories/${toDelete.id}${moveTo ? `?moveTo=${moveTo}` : ""}`, { method: "DELETE" });
      toast({ title: "Categoria excluída", variant: "success" });
      reload();
      setToDelete(null);
    } catch (e) {
      toast({ title: "Não foi possível excluir", description: errorMessage(e), variant: "destructive" });
    }
  }

  const usage = toDelete?.transactionCount ?? 0;
  const destinations = toDelete
    ? (categories ?? []).filter((c) => c.id !== toDelete.id && isIncomeCategory(c) === isIncomeCategory(toDelete))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categorias</h1>
          <p className="text-sm text-gray-500">Organizem os lançamentos do jeito de vocês</p>
        </div>
        <Button onClick={() => setDialog({ open: true })}><Plus className="h-4 w-4" /> Nova categoria</Button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !categories ? (
        <div className="flex h-64 items-center justify-center"><Spinner /></div>
      ) : (
        [
          { title: "Despesas", items: categories.filter((c) => !isIncomeCategory(c)) },
          { title: "Receitas", items: categories.filter(isIncomeCategory) },
        ].map((group) => (
          <section key={group.title} className="space-y-3">
            <h2 className="text-sm font-semibold text-gray-600">{group.title}</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {group.items.map((category) => (
                <Card key={category.id} style={{ borderLeftColor: category.color, borderLeftWidth: 4 }}>
                  <CardContent className="flex items-center gap-3 p-3 pr-1">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl" style={{ backgroundColor: `${category.color}20` }} aria-hidden>
                      {category.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-gray-900">{category.name}</p>
                      <p className="text-xs text-gray-500">
                        {category.transactionCount === 0 ? "Sem lançamentos" : `${category.transactionCount} lançamento${category.transactionCount > 1 ? "s" : ""}`}
                      </p>
                    </div>
                    <div className="flex shrink-0">
                      <button onClick={() => setDialog({ open: true, category })} aria-label={`Editar ${category.name}`} className={`${action} hover:text-indigo-600`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => askDelete(category)} aria-label={`Excluir ${category.name}`} className={`${action} hover:text-red-600`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ))
      )}

      <CategoryDialog
        open={dialog.open}
        category={dialog.category}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        onSaved={reload}
      />

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title={`Excluir ${toDelete?.name ?? "categoria"}`}
        description={
          usage > 0
            ? `Há ${usage} lançamento${usage > 1 ? "s" : ""} nesta categoria. Escolha para onde mover antes de excluir.`
            : "A categoria e o orçamento dela serão removidos. Esta ação não pode ser desfeita."
        }
        confirmLabel={usage > 0 ? "Mover e excluir" : "Excluir"}
        confirmDisabled={usage > 0 && !moveTo}
      >
        {usage > 0 && (
          <div className="space-y-1.5">
            <Label htmlFor="move-to">Mover lançamentos para</Label>
            <Select value={moveTo} onValueChange={setMoveTo}>
              <SelectTrigger id="move-to"><SelectValue placeholder="Selecione..." /></SelectTrigger>
              <SelectContent>
                {destinations.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {destinations.length === 0 && <p className="text-xs text-red-600">Crie outra categoria do mesmo tipo primeiro.</p>}
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
