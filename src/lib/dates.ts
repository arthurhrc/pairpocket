// Transações guardam só o dia, gravado como meia-noite UTC. Por isso todo cálculo
// de período é feito em UTC, e "hoje" é sempre o dia corrente no Brasil,
// independente do fuso do servidor.
const APP_TIME_ZONE = "America/Sao_Paulo";

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function todayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function getCurrentMonth(now: Date = new Date()): string {
  return todayISO(now).slice(0, 7);
}

export function isValidISODate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // "2026-02-31" vira 3 de março em vez de falhar; a volta para ISO denuncia isso.
  return !isNaN(date.getTime()) && toISODate(date) === value;
}

export function toISODate(date: Date | string): string {
  return new Date(date).toISOString().slice(0, 10);
}

export function monthOf(date: Date | string): string {
  return toISODate(date).slice(0, 7);
}

export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

export function monthsUntil(from: string, to: string): number {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

export function monthStart(month: string): Date {
  return new Date(`${month}-01T00:00:00Z`);
}

/** Filtro de data (início inclusivo, fim exclusivo) de um mês ou intervalo de meses. */
export function monthRange(from: string, to: string = from): { gte: Date; lt: Date } {
  return { gte: monthStart(from), lt: monthStart(shiftMonth(to, 1)) };
}

export function daysInMonth(month: string): number {
  return new Date(monthStart(shiftMonth(month, 1)).getTime() - 1).getUTCDate();
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

export function getMonthLabel(month: string): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(monthStart(month));
}

export function getShortMonthLabel(month: string): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" })
    .format(monthStart(month))
    .replace(".", "");
}
