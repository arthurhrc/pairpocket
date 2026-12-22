export const INCOME_COLOR = "#22c55e";

export const DEFAULT_CATEGORIES = [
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
  { name: "Salário", icon: "💰", color: INCOME_COLOR },
];

// O schema não distingue categoria de receita e de despesa: a convenção é a cor verde.
export function isIncomeCategory(category: { color: string }): boolean {
  return category.color.toLowerCase() === INCOME_COLOR;
}
