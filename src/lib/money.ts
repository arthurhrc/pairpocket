export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function sumCents(values: number[]): number {
  return values.reduce((sum, v) => sum + Math.round(v * 100), 0) / 100;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

/** Aceita "1.234,56", "1234,56", "1234.56" e "R$ 1.234". Retorna NaN se não for número. */
export function parseAmount(input: string): number {
  const raw = input.replace(/[R$\s ]/g, "");
  if (!/^\d[\d.,]*$/.test(raw)) return NaN;
  let normalized = raw;
  if (raw.includes(",")) {
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    normalized = raw.replace(/\./g, "");
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? roundCents(value) : NaN;
}

export function amountToInput(value: number): string {
  return value.toFixed(2).replace(".", ",");
}
