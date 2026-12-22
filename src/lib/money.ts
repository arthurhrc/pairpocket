/**
 * Todo valor no sistema, do banco à tela, é um inteiro em centavos.
 * Reais só existem no texto que a pessoa digita e no texto que ela lê.
 */

/** Teto por valor: cabe com folga no INTEGER do Postgres (R$ 20 milhões). */
export const MAX_CENTS = 2_000_000_000;

export function sumCents(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0);
}

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatCurrency(cents: number): string {
  return currency.format(cents / 100);
}

/**
 * Lê "1.234,56", "1234,56", "1234.56" e "R$ 1.234" e devolve centavos. NaN se não for um valor.
 * Trabalha sobre o texto, sem multiplicar decimais: 1.005 * 100 daria 100.49999999999999.
 */
export function parseAmount(input: string): number {
  const raw = input.replace(/[R$\s]/g, "");
  let normalized = raw;
  if (raw.includes(",")) {
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    normalized = raw.replace(/\./g, "");
  }
  const match = /^(\d+)(?:\.(\d*))?$/.exec(normalized);
  if (!match) return NaN;
  const [, whole, fraction = ""] = match;
  const roundUp = Number(fraction[2] ?? 0) >= 5 ? 1 : 0;
  return Number(whole) * 100 + Number(fraction.slice(0, 2).padEnd(2, "0")) + roundUp;
}

export function amountToInput(cents: number): string {
  return `${Math.trunc(cents / 100)},${String(cents % 100).padStart(2, "0")}`;
}
