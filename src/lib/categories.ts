import type { TransactionType } from "@/types";

const EXPENSES = [
  { name: "Moradia", icon: "🏠", color: "#6366f1" },
  { name: "Alimentação", icon: "🛒", color: "#f59e0b" },
  { name: "Transporte", icon: "🚗", color: "#3b82f6" },
  { name: "Saúde", icon: "💊", color: "#10b981" },
  { name: "Lazer", icon: "🎬", color: "#ec4899" },
  { name: "Educação", icon: "📚", color: "#8b5cf6" },
  { name: "Serviços", icon: "💡", color: "#06b6d4" },
  { name: "Vestuário", icon: "👕", color: "#f97316" },
  { name: "Pet", icon: "🐾", color: "#84cc16" },
  { name: "Outros", icon: "📦", color: "#6b7280" },
];

export const DEFAULT_CATEGORIES: { name: string; icon: string; color: string; type: TransactionType }[] = [
  ...EXPENSES.map((c) => ({ ...c, type: "expense" as const })),
  { name: "Salário", icon: "💰", color: "#22c55e", type: "income" },
];
