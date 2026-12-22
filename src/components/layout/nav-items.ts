import { ArrowLeftRight, LayoutDashboard, LayoutGrid, PiggyBank, Settings, Target, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  /** Usado na barra inferior do celular, onde o espaço é curto. */
  shortLabel?: string;
  icon: LucideIcon;
}

/** Itens da barra inferior no celular. */
export const PRIMARY_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Início", icon: LayoutDashboard },
  { href: "/transactions", label: "Transações", icon: ArrowLeftRight },
  { href: "/budgets", label: "Orçamentos", icon: PiggyBank },
  { href: "/goals", label: "Metas", icon: Target },
];

/** Itens que no celular ficam atrás do botão "Mais". */
export const MORE_NAV: NavItem[] = [
  { href: "/categories", label: "Categorias", icon: LayoutGrid },
  { href: "/settings", label: "Configurações", icon: Settings },
];

export const NAV_ITEMS = [...PRIMARY_NAV, ...MORE_NAV];
