"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/money";
import { incomeRatio } from "@/lib/settlement";
import type { PartnerSummary } from "@/types";

export type SplitMode = "none" | "half" | "income" | "custom";

export interface SplitState {
  paidBy: string;
  mode: SplitMode;
  /** Percentual que cabe a quem pagou, como digitado. */
  percent: string;
}

export function initialSplit(paidBy: string, ratio: number | null): SplitState {
  const mode = ratio === null ? "none" : ratio === 0.5 ? "half" : "custom";
  return { paidBy, mode, percent: String(Math.round((ratio ?? 0.5) * 100)) };
}

/** Fração de quem pagou, null se não divide, ou undefined se o percentual digitado é inválido. */
export function splitRatioOf(split: SplitState, partners: PartnerSummary[]): number | null | undefined {
  if (split.mode === "none") return null;
  if (split.mode === "half") return 0.5;
  if (split.mode === "income") return incomeRatio(partners, split.paidBy) ?? undefined;
  return /^\d{1,3}$/.test(split.percent) && Number(split.percent) <= 100 ? Number(split.percent) / 100 : undefined;
}

interface Props {
  isExpense: boolean;
  amount: number;
  partners: PartnerSummary[];
  value: SplitState;
  onChange: (value: SplitState) => void;
}

const firstName = (p?: PartnerSummary) => p?.name.split(" ")[0] ?? "";

export function SplitFields({ isExpense, amount, partners, value, onChange }: Props) {
  const payer = partners.find((p) => p.userId === value.paidBy);
  const other = partners.find((p) => p.userId !== value.paidBy);
  const hasIncome = incomeRatio(partners, value.paidBy) !== null;
  const ratio = splitRatioOf(value, partners);
  const payerShare = Math.round(amount * (ratio ?? 0));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tx-paid-by">{isExpense ? "Quem pagou" : "Quem recebeu"}</Label>
          <Select value={value.paidBy} onValueChange={(paidBy) => onChange({ ...value, paidBy })}>
            <SelectTrigger id="tx-paid-by"><SelectValue placeholder="Ex-membro" /></SelectTrigger>
            <SelectContent>
              {partners.map((p) => <SelectItem key={p.userId} value={p.userId}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {isExpense && (
          <div className="space-y-1.5">
            <Label htmlFor="tx-split">Divisão</Label>
            <Select value={value.mode} onValueChange={(mode) => onChange({ ...value, mode: mode as SplitMode })}>
              <SelectTrigger id="tx-split"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Não dividir</SelectItem>
                <SelectItem value="half">Meio a meio</SelectItem>
                <SelectItem value="income" disabled={!hasIncome}>Proporcional à renda</SelectItem>
                <SelectItem value="custom">Personalizada</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {isExpense && value.mode === "custom" && (
        <div className="space-y-1.5">
          <Label htmlFor="tx-percent">Parte de {firstName(payer)} (%)</Label>
          <Input id="tx-percent" inputMode="numeric" maxLength={3} value={value.percent} onChange={(e) => onChange({ ...value, percent: e.target.value })} />
          {ratio === undefined && <p className="text-xs text-red-600">Informe um número de 0 a 100</p>}
        </div>
      )}
      {isExpense && typeof ratio === "number" && amount > 0 && (
        <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
          {firstName(payer)}: {formatCurrency(payerShare)} • {firstName(other)}: {formatCurrency(amount - payerShare)}
        </p>
      )}
    </div>
  );
}
