"use client";

import { useState } from "react";
import { Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage } from "@/lib/client";
import { formatDate, getCurrentMonth } from "@/lib/dates";
import { formatCurrency } from "@/lib/money";
import { useApi } from "@/lib/use-api";
import type { TransactionWithRelations } from "@/types";

/** Oferece lançar no mês atual as recorrentes do mês passado que ainda faltam. */
export function RecurringBanner({ onLaunched }: { onLaunched: () => void }) {
  const { toast } = useToast();
  const month = getCurrentMonth();
  const { data: pending = [], reload } = useApi<TransactionWithRelations[]>(`/api/recurring?month=${month}`);
  const [open, setOpen] = useState(false);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  if (pending.length === 0) return null;
  const ids = pending.map((t) => t.id).filter((id) => !skipped.includes(id));

  function toggle(id: string) {
    setSkipped((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }

  async function launch() {
    setSaving(true);
    try {
      const { created } = await api<{ created: number }>("/api/recurring", { method: "POST", body: { month, ids } });
      toast({ title: created === 1 ? "1 lançamento criado!" : `${created} lançamentos criados!`, variant: "success" });
      setOpen(false);
      onLaunched();
    } catch (e) {
      toast({ title: "Não foi possível lançar", description: errorMessage(e), variant: "destructive" });
    } finally {
      setSaving(false);
      reload();
    }
  }

  return (
    <>
      <div className="flex flex-col gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 sm:flex-row sm:items-center">
        <Repeat className="hidden h-5 w-5 shrink-0 text-indigo-600 sm:block" />
        <p className="flex-1 text-sm text-indigo-900">
          {pending.length === 1
            ? <><span className="font-semibold">{pending[0].description}</span> se repete todo mês e ainda não foi lançada.</>
            : <><span className="font-semibold">{pending.length} lançamentos</span> que se repetem todo mês ainda não foram feitos.</>}
        </p>
        <Button onClick={() => setOpen(true)}>Revisar e lançar</Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lançar recorrentes</DialogTitle>
            <DialogDescription>Os valores vêm do mês passado e podem ser editados depois.</DialogDescription>
          </DialogHeader>
          <ul className="divide-y divide-gray-100">
            {pending.map((t) => (
              <li key={t.id}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 py-2">
                  <input type="checkbox" checked={!skipped.includes(t.id)} onChange={() => toggle(t.id)} className="h-5 w-5 shrink-0 accent-indigo-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-gray-900">{t.category.icon} {t.description}</span>
                    <span className="text-xs text-gray-500">{formatDate(t.date)} • {t.user.name.split(" ")[0]}</span>
                  </span>
                  <span className={`whitespace-nowrap text-sm font-semibold ${t.type === "income" ? "text-green-700" : "text-red-600"}`}>
                    {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <Button onClick={launch} disabled={saving || ids.length === 0}>
            {saving ? "Lançando..." : `Lançar ${ids.length} selecionado${ids.length === 1 ? "" : "s"}`}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
