"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCurrentMonth, getMonthLabel, shiftMonth } from "@/lib/dates";

interface Props {
  value: string;
  onChange: (month: string) => void;
}

const arrow =
  "flex h-11 w-11 shrink-0 items-center justify-center text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500";

// <input type="month"> não tem seletor no Firefox nem no Safari de desktop.
export function MonthPicker({ value, onChange }: Props) {
  const isCurrent = value === getCurrentMonth();
  return (
    <div className="flex w-full items-center overflow-hidden rounded-lg border border-gray-300 bg-white sm:w-auto" role="group" aria-label="Mês">
      <button type="button" className={arrow} onClick={() => onChange(shiftMonth(value, -1))} aria-label="Mês anterior">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onChange(getCurrentMonth())}
        disabled={isCurrent}
        title={isCurrent ? undefined : "Voltar para o mês atual"}
        className="h-11 min-w-40 flex-1 text-center text-sm font-medium text-gray-900 first-letter:uppercase"
        aria-live="polite"
      >
        {getMonthLabel(value)}
      </button>
      <button type="button" className={arrow} onClick={() => onChange(shiftMonth(value, 1))} aria-label="Próximo mês">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
