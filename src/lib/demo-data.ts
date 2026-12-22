import type { PrismaClient } from "@prisma/client";
import { getCurrentMonth, monthRange, shiftMonth, todayISO } from "./dates";
import { sameDayIn } from "./recurring";

const MONTHS_SHOWN = 6;
/** Todo mês gerado tem este lançamento: a ausência dele indica um mês a preencher. */
const MARKER = "Salário - Ana";

/** Os dados abaixo são escritos em reais, para leitura, e viram centavos na gravação. */
const toCents = (reais: number) => Math.round(reais * 100);

const BUDGETS = { Alimentação: 900, Transporte: 400, Lazer: 300 };
const GOAL = { name: "Viagem de férias", targetAmount: toCents(5000) };

interface DemoTx {
  day: number;
  who: "ana" | "carlos";
  category: string;
  description: string;
  /** Em reais */
  amount: number;
  type?: "income";
  isRecurring?: boolean;
  splitRatio?: number;
}

/** Lançamentos de um mês. Os valores variam conforme o mês, mas são sempre os mesmos para um dado mês. */
function demoMonth(month: string): DemoTx[] {
  const n = Number(month.slice(0, 4)) * 12 + Number(month.slice(5));
  const vary = (base: number, spread: number, seed: number) => base + ((n * seed) % 11) * (spread / 10);

  const txs: DemoTx[] = [
    { day: 1, who: "ana", category: "Salário", description: MARKER, amount: 5200, type: "income", isRecurring: true },
    { day: 1, who: "carlos", category: "Salário", description: "Salário - Carlos", amount: 4800, type: "income", isRecurring: true },
    { day: 2, who: "ana", category: "Moradia", description: "Aluguel", amount: 1800, isRecurring: true, splitRatio: 0.5 },
    { day: 3, who: "ana", category: "Lazer", description: "Netflix + Spotify", amount: 55, isRecurring: true, splitRatio: 0.5 },
    { day: 5, who: "ana", category: "Saúde", description: "Plano de saúde", amount: 280, isRecurring: true },
    { day: 7, who: "carlos", category: "Transporte", description: "Gasolina", amount: vary(220, 80, 3) },
    { day: 8, who: "ana", category: "Alimentação", description: "Mercado do mês", amount: vary(520, 120, 7), splitRatio: 0.5 },
    { day: 10, who: "carlos", category: "Serviços", description: "Internet", amount: 89, isRecurring: true, splitRatio: 0.5 },
    { day: 12, who: "ana", category: "Serviços", description: "Conta de luz", amount: vary(110, 60, 5), splitRatio: 0.5 },
    { day: 14, who: "carlos", category: "Alimentação", description: "Jantar fora", amount: vary(150, 90, 4), splitRatio: 0.5 },
  ];
  if (n % 2 === 0) txs.push({ day: 20, who: "ana", category: "Vestuário", description: "Roupas", amount: vary(250, 200, 9) });
  if (n % 3 === 0) txs.push({ day: 18, who: "carlos", category: "Salário", description: "Freelance", amount: 800, type: "income" });
  if (n % 3 === 1) txs.push({ day: 9, who: "ana", category: "Pet", description: "Veterinário - Thor", amount: 185, splitRatio: 0.5 });
  return txs;
}

/**
 * Completa os meses recentes da carteira demo, para a demonstração nunca abrir vazia.
 * Só acrescenta: não altera nem apaga o que já existe.
 */
export async function refreshDemo(prisma: PrismaClient, coupleId: string, ids: { ana: string; carlos: string }) {
  const today = todayISO();
  const current = getCurrentMonth();
  const months = Array.from({ length: MONTHS_SHOWN }, (_, i) => shiftMonth(current, -i));

  await prisma.$transaction(
    async (tx) => {
      const markers = await tx.transaction.findMany({
        where: { coupleId, description: MARKER, date: monthRange(months[MONTHS_SHOWN - 1], current) },
        select: { date: true },
      });
      const filled = new Set(markers.map((t) => t.date.toISOString().slice(0, 7)));
      const missing = months.filter((m) => !filled.has(m));
      if (missing.length === 0) return;

      // Visitantes podem ter renomeado ou excluído categorias: o que não existir é pulado.
      const categories = await tx.category.findMany({ where: { coupleId }, select: { id: true, name: true } });
      const categoryId = new Map(categories.map((c) => [c.name, c.id]));

      await tx.transaction.createMany({
        data: missing.flatMap((month) =>
          demoMonth(month).flatMap(({ day, who, category, type = "expense", amount, ...rest }) => {
            const id = categoryId.get(category);
            if (!id) return [];
            const date = sameDayIn(month, `2026-01-${String(day).padStart(2, "0")}`);
            // No mês atual, nada fica com data no futuro.
            return [{ ...rest, amount: toCents(amount), type, coupleId, categoryId: id, userId: ids[who], date: new Date(date > today ? today : date) }];
          })
        ),
      });

      if (missing.includes(current)) {
        await tx.budget.createMany({
          data: Object.entries(BUDGETS).flatMap(([name, limitAmount]) => {
            const id = categoryId.get(name);
            return id ? [{ coupleId, categoryId: id, month: current, limitAmount: toCents(limitAmount) }] : [];
          }),
          skipDuplicates: true,
        });
        await tx.goal.createMany({ data: [{ ...GOAL, coupleId, month: current }], skipDuplicates: true });
      }
    },
    // Dois visitantes entrando juntos não podem preencher o mesmo mês em dobro.
    { isolationLevel: "Serializable" }
  );
}
