import { sumCents } from "./money";
import type { Settlement } from "@/types";

interface Payment {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  createdAt: Date;
}

interface SplitTx {
  type: string;
  amount: number;
  userId: string;
  /** Fração da despesa que cabe a quem pagou. Nula quando a despesa não é dividida. */
  splitRatio: number | null;
}

/**
 * Calcula quem deve a quem no período. Só entram despesas marcadas como divididas:
 * quem pagou tem a receber a parte que cabe à outra pessoa. Pagamentos já feitos abatem a
 * dívida e, se as despesas mudarem depois, a diferença aparece para um lado ou para o outro.
 */
export function settle(txs: SplitTx[], members: { id: string; name: string }[], payments: Payment[] = []): Settlement | null {
  if (members.length !== 2) return null;
  const [a, b] = members;
  const shared = txs.filter((t) => t.type === "expense" && t.splitRatio !== null);

  const owedTo = (id: string) =>
    sumCents(shared.filter((t) => t.userId === id).map((t) => t.amount - Math.round(t.amount * t.splitRatio!)));
  // Pagamentos de quem já saiu da carteira não contam para o par atual.
  const current = payments.filter((p) => [a.id, b.id].includes(p.fromUserId) && [a.id, b.id].includes(p.toUserId));
  const paidBy = (id: string) => sumCents(current.filter((p) => p.fromUserId === id).map((p) => p.amount));
  const net = owedTo(a.id) - owedTo(b.id) + paidBy(a.id) - paidBy(b.id);
  const [creditor, debtor] = net >= 0 ? [a, b] : [b, a];

  return {
    sharedTotal: sumCents(shared.map((t) => t.amount)),
    transfer: net === 0 ? null : { from: debtor, to: creditor, amount: Math.abs(net) },
    payments: current.map((p) => ({
      id: p.id,
      from: p.fromUserId === a.id ? a : b,
      amount: p.amount,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}

/** Parte de `userId` em uma divisão proporcional à renda, ou null se ninguém teve receita. */
export function incomeRatio(partners: { userId: string; income: number }[], userId: string): number | null {
  const total = sumCents(partners.map((p) => p.income));
  if (total <= 0) return null;
  const ratio = (partners.find((p) => p.userId === userId)?.income ?? 0) / total;
  return Math.round(ratio * 100) / 100;
}
