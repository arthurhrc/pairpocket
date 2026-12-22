import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export { formatCurrency } from "./money";
export { formatDate, getCurrentMonth, getMonthLabel } from "./dates";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((n) => n[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
