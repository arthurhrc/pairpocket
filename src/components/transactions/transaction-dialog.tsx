"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/error-state";
import { Spinner } from "@/components/ui/spinner";
import { useApi } from "@/lib/use-api";
import type { Category, TransactionWithRelations } from "@/types";
import { TransactionForm } from "./transaction-form";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Quando informada, o diálogo edita em vez de criar. */
  transaction?: TransactionWithRelations;
  onSaved: () => void;
}

export function TransactionDialog({ open, onOpenChange, transaction, onSaved }: Props) {
  function handleSaved() {
    onOpenChange(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{transaction ? "Editar transação" : "Nova transação"}</DialogTitle>
        </DialogHeader>
        <DialogBody transaction={transaction} onSaved={handleSaved} />
      </DialogContent>
    </Dialog>
  );
}

// Só monta com o diálogo aberto, então categorias novas aparecem a cada abertura.
function DialogBody({ transaction, onSaved }: Pick<Props, "transaction" | "onSaved">) {
  const { data: categories, error, reload } = useApi<Category[]>("/api/categories");
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!categories) return <div className="flex h-64 items-center justify-center"><Spinner /></div>;
  return <TransactionForm categories={categories} transaction={transaction} onSaved={onSaved} />;
}
