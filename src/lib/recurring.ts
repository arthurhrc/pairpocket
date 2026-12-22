import { daysInMonth, toISODate } from "./dates";

interface RecurringKey {
  description: string;
  type: string;
}

const keyOf = (t: RecurringKey) => `${t.type}:${t.description.trim().toLowerCase()}`;

/** Recorrentes do mês anterior que ainda não têm lançamento equivalente no mês atual. */
export function pendingRecurring<T extends RecurringKey>(previous: T[], current: RecurringKey[]): T[] {
  const seen = new Set(current.map(keyOf));
  return previous.filter((t) => {
    const key = keyOf(t);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Mesmo dia em outro mês, limitado ao último dia (31 vira 28, 29 ou 30). */
export function sameDayIn(month: string, date: Date | string): string {
  const day = Math.min(Number(toISODate(date).slice(8)), daysInMonth(month));
  return `${month}-${String(day).padStart(2, "0")}`;
}
