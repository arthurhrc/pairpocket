"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage } from "@/lib/client";
import { formatCurrency } from "@/lib/money";
import type { Settlement } from "@/types";

interface Props {
  settlement: Settlement;
  month: string;
  onChanged: () => void;
}

const firstName = (person: { name: string }) => person.name.split(" ")[0];

const dayMonth = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

export function SettlementCard({ settlement, month, onChanged }: Props) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const { sharedTotal, transfer, payments } = settlement;

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await action();
      toast({ title: message, variant: "success" });
    } catch (e) {
      toast({ title: errorMessage(e), variant: "destructive" });
    } finally {
      setBusy(false);
      onChanged();
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Acerto do mês</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {sharedTotal === 0 && !transfer && payments.length === 0 ? (
          <p className="text-sm text-gray-500">
            Nenhuma despesa dividida neste mês. Ao lançar uma despesa, escolham como dividir para ver aqui quem deve a quem.
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              {transfer ? (
                <p className="flex flex-wrap items-center gap-2 text-gray-900">
                  <span className="font-semibold">{firstName(transfer.from)}</span>
                  <ArrowRight className="h-4 w-4 text-gray-400" aria-label="paga para" />
                  <span className="font-semibold">{firstName(transfer.to)}</span>
                  <span className="rounded-lg bg-indigo-50 px-3 py-1 text-lg font-bold text-indigo-700">{formatCurrency(transfer.amount)}</span>
                </p>
              ) : (
                <p className="flex items-center gap-2 font-medium text-green-700">
                  <CheckCircle2 className="h-5 w-5" /> Tudo certo, ninguém deve nada
                </p>
              )}
              <p className="text-sm text-gray-500">{formatCurrency(sharedTotal)} em despesas divididas</p>
            </div>
            {transfer && (
              <Button
                variant="outline"
                className="h-11"
                disabled={busy}
                onClick={() => run(() => api("/api/settlements", { method: "POST", body: { month, amount: transfer.amount } }), "Acerto registrado!")}
              >
                Marcar como pago
              </Button>
            )}
          </div>
        )}
        {payments.length > 0 && (
          <ul className="divide-y divide-gray-100 border-t border-gray-100">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 text-sm text-gray-600">
                <span className="py-2">
                  {firstName(p.from)} pagou <span className="font-semibold text-gray-900">{formatCurrency(p.amount)}</span> em {dayMonth.format(new Date(p.createdAt))}
                </span>
                <Button variant="ghost" className="h-11 text-gray-500" disabled={busy} onClick={() => run(() => api(`/api/settlements/${p.id}`, { method: "DELETE" }), "Pagamento desfeito")}>
                  Desfazer
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
