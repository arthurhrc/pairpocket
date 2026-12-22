import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/money";
import type { Settlement } from "@/types";

export function SettlementCard({ settlement }: { settlement: Settlement }) {
  const { sharedTotal, transfer } = settlement;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Acerto do mês</CardTitle>
      </CardHeader>
      <CardContent>
        {sharedTotal === 0 ? (
          <p className="text-sm text-gray-500">
            Nenhuma despesa dividida neste mês. Ao lançar uma despesa, escolham como dividir para ver aqui quem deve a quem.
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {transfer ? (
              <p className="flex flex-wrap items-center gap-2 text-gray-900">
                <span className="font-semibold">{transfer.from.name.split(" ")[0]}</span>
                <ArrowRight className="h-4 w-4 text-gray-400" aria-label="paga para" />
                <span className="font-semibold">{transfer.to.name.split(" ")[0]}</span>
                <span className="rounded-lg bg-indigo-50 px-3 py-1 text-lg font-bold text-indigo-700">{formatCurrency(transfer.amount)}</span>
              </p>
            ) : (
              <p className="flex items-center gap-2 font-medium text-green-700">
                <CheckCircle2 className="h-5 w-5" /> Tudo certo, ninguém deve nada
              </p>
            )}
            <p className="text-sm text-gray-500">{formatCurrency(sharedTotal)} em despesas divididas</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
