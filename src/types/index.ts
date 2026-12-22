export type TransactionType = "income" | "expense";

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: TransactionType;
  isDefault: boolean;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  coupleId?: string | null;
  hasRecoveryCode: boolean;
  /** Se dá para receber um link de nova senha por e-mail. */
  emailRecovery: boolean;
}

export interface TransactionWithRelations {
  id: string;
  type: TransactionType;
  /** Centavos, como todos os valores deste arquivo. */
  amount: number;
  description: string;
  date: string;
  isRecurring: boolean;
  splitRatio: number | null;
  userId: string;
  categoryId: string;
  coupleId: string;
  createdAt: string;
  user: { id: string; name: string };
  category: { id: string; name: string; icon: string; color: string };
}

export interface CategorySummary {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  total: number;
  percentage: number;
  monthlyAvg: number;
  isOverspending: boolean;
}

export interface MonthlyData {
  month: string;
  label: string;
  income: number;
  expense: number;
}

export interface SavingsForecast {
  avgMonthlySaving: number;
  trend: "up" | "down" | "neutral";
}

export interface PartnerSummary {
  userId: string;
  name: string;
  expense: number;
  income: number;
}

export interface SpendingInsights {
  expenseDiff: number | null;
  incomeDiff: number | null;
  prevMonthExpense: number;
  prevMonthIncome: number;
  topCategory: { name: string; icon: string; total: number; diff: number | null } | null;
}

export interface DashboardData {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  byCategory: CategorySummary[];
  byPartner: PartnerSummary[];
  monthlyData: MonthlyData[];
  recentTransactions: TransactionWithRelations[];
  insights: SpendingInsights;
  /** Nulo enquanto a carteira tem só uma pessoa. */
  settlement: Settlement | null;
}

export interface Goal {
  targetAmount: number;
  name: string | null;
  targetDate: string | null;
}

export interface Budget {
  id: string;
  categoryId: string;
  limitAmount: number;
}

export interface Settlement {
  sharedTotal: number;
  /** Nulo quando as contas já estão equilibradas. */
  transfer: { from: { id: string; name: string }; to: { id: string; name: string }; amount: number } | null;
  payments: { id: string; from: { id: string; name: string }; amount: number; createdAt: string }[];
}

export interface AppNotification {
  id: string;
  type: "recurring" | "goal" | "overspending" | "security";
  title: string;
  message: string;
}
