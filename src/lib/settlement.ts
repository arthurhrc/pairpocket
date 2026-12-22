import { roundCents, sumCents } from "./money";
import type { Settlement } from "@/types";

interface SplitTx {
  type: string;
  amount: number;
  userId: string;
  /** Fração da despesa que cabe a quem pagou. Nula quando a despesa não é dividida. */
  splitRatio: number | null;
}

/**
 * Calcula quem deve a quem no período. Só entram despesas marcadas como divididas:
 * quem pagou tem a receber a parte que cabe à outra pessoa.
 */
export function settle(txs: SplitTx[], members: { id: string; name: string }[]): Settlement | null {
  if (members.length !== 2) return null;
  const [a, b] = members;
  const shared = txs.filter((t) => t.type === "expense" && t.splitRatio !== null);

  const owedTo = (id: string) =>
    sumCents(shared.filter((t) => t.userId === id).map((t) => t.amount - roundCents(t.amount * t.splitRatio!)));
  const net = sumCents([owedTo(a.id), -owedTo(b.id)]);
  const [creditor, debtor] = net >= 0 ? [a, b] : [b, a];

  return {
    sharedTotal: sumCents(shared.map((t) => t.amount)),
    transfer: net === 0 ? null : { from: debtor, to: creditor, amount: Math.abs(net) },
  };
}

/** Parte de `userId` em uma divisão proporcional à renda, ou null se ninguém teve receita. */
export function incomeRatio(partners: { userId: string; income: number }[], userId: string): number | null {
  const total = sumCents(partners.map((p) => p.income));
  if (total <= 0) return null;
  const ratio = (partners.find((p) => p.userId === userId)?.income ?? 0) / total;
  return Math.round(ratio * 100) / 100;
}
