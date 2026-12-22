"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types";

const STORAGE_KEY = "pairpocket:dismissed-notifications";
const MAX_STORED = 50;

const typeIcon: Record<AppNotification["type"], string> = {
  recurring: "🔁",
  goal: "🎯",
  overspending: "⚠️",
  security: "🔐",
};

function readDismissed(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

interface Props {
  notifications: AppNotification[];
  /** Lado do botão em que o painel se alinha, para não sair da tela. */
  align: "left" | "right";
}

export function NotificationsBell({ notifications, align }: Props) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function dismiss(id: string) {
    const next = [...new Set([...readDismissed(), id])].slice(-MAX_STORED);
    setDismissed(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Sem armazenamento, a notificação só volta no próximo carregamento.
    }
  }

  // A lista chega por fetch, então este trecho só lê o localStorage já no navegador.
  const hidden = notifications.length > 0 ? new Set([...dismissed, ...readDismissed()]) : new Set<string>();
  const visible = notifications.filter((n) => !hidden.has(n.id));

  return (
    <div className="relative" ref={container}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={visible.length > 0 ? `Notificações (${visible.length})` : "Notificações"}
        aria-expanded={open}
        className="relative flex h-11 w-11 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100"
      >
        <Bell className="h-5 w-5" />
        {visible.length > 0 && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500" />}
      </button>

      {open && (
        <div className={cn("absolute top-12 z-50 w-80 max-w-[calc(100vw-1rem)] rounded-xl border border-gray-200 bg-white shadow-lg", align === "left" ? "left-0" : "right-0")}>
          <p className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">Notificações</p>
          {visible.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gray-500">Sem notificações</p>
          ) : (
            <ul className="max-h-72 divide-y divide-gray-100 overflow-y-auto">
              {visible.map((n) => (
                <li key={n.id} className="flex items-start gap-3 py-2 pl-4 pr-1">
                  <span className="mt-2 text-lg leading-none" aria-hidden>{typeIcon[n.type]}</span>
                  <div className="min-w-0 flex-1 py-1.5">
                    <p className="text-sm font-medium text-gray-900">{n.title}</p>
                    <p className="mt-0.5 text-xs text-gray-600">{n.message}</p>
                  </div>
                  <button onClick={() => dismiss(n.id)} aria-label={`Dispensar: ${n.title}`} className="flex h-11 w-11 shrink-0 items-center justify-center text-gray-400 hover:text-gray-600">
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
