"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Heart, LogOut, MoreHorizontal } from "lucide-react";
import { NotificationsBell } from "@/components/dashboard/notifications-bell";
import { MORE_NAV, NAV_ITEMS, PRIMARY_NAV, type NavItem } from "@/components/layout/nav-items";
import { CoupleOnboarding } from "@/components/onboarding/couple-onboarding";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/error-state";
import { Spinner } from "@/components/ui/spinner";
import { api, MUTATION_EVENT, PROFILE_EVENT } from "@/lib/client";
import { useApi } from "@/lib/use-api";
import { cn, getInitials } from "@/lib/utils";
import type { AppNotification, UserSession } from "@/types";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, error, reload } = useApi<UserSession>("/api/auth/me", { reloadOn: PROFILE_EVENT });
  const { data: notifications = [] } = useApi<AppNotification[]>("/api/notifications", { reloadOn: MUTATION_EVENT });
  const [moreOpen, setMoreOpen] = useState(false);

  async function handleLogout() {
    // Mesmo sem rede o usuário sai da tela; a sessão no servidor expira sozinha.
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/");
  }

  let content = children;
  if (error) content = <ErrorState message={error} onRetry={reload} />;
  else if (!user) content = <div className="flex h-64 items-center justify-center"><Spinner size="lg" /></div>;
  else if (!user.coupleId) content = <CoupleOnboarding onComplete={reload} />;

  return (
    <div className="flex h-dvh overflow-hidden bg-gray-50">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-100 bg-white md:flex">
        <div className="flex items-center justify-between border-b border-gray-100 py-4 pl-6 pr-3">
          <Logo />
          <NotificationsBell notifications={notifications} align="left" />
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Principal">
          {NAV_ITEMS.map((item) => <SideLink key={item.href} item={item} active={pathname === item.href} />)}
        </nav>
        {user && (
          <div className="border-t border-gray-100 p-4">
            <UserInfo user={user} />
            <Button variant="ghost" size="sm" className="mt-3 w-full justify-start text-gray-500" onClick={handleLogout}>
              <LogOut className="h-4 w-4" /> Sair
            </Button>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-gray-100 bg-white py-2 pl-4 pr-2 md:hidden">
          <Logo />
          <NotificationsBell notifications={notifications} align="right" />
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-8">{content}</main>

        <nav className="flex border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Principal">
          {PRIMARY_NAV.map((item) => (
            <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className={tabClass(pathname === item.href)}>
              <item.icon className="h-5 w-5" />
              {item.shortLabel ?? item.label}
            </Link>
          ))}
          <button onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className={tabClass(MORE_NAV.some((i) => i.href === pathname))}>
            <MoreHorizontal className="h-5 w-5" />
            Mais
          </button>
        </nav>
      </div>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent aria-describedby={undefined} className="max-w-sm">
          <DialogHeader><DialogTitle>Mais opções</DialogTitle></DialogHeader>
          {user && <UserInfo user={user} />}
          <div className="space-y-1">
            {MORE_NAV.map((item) => (
              <SideLink key={item.href} item={item} active={pathname === item.href} onClick={() => setMoreOpen(false)} />
            ))}
            <button onClick={handleLogout} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-gray-600 hover:bg-gray-50">
              <LogOut className="h-5 w-5 text-gray-400" /> Sair
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function tabClass(active: boolean) {
  return cn(
    "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
    active ? "text-indigo-700" : "text-gray-500"
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
        <Heart className="h-4 w-4 text-white" />
      </span>
      <span className="text-lg font-bold text-gray-900">PairPocket</span>
    </span>
  );
}

function SideLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
        active ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
      )}
    >
      <item.icon className={cn("h-5 w-5", active ? "text-indigo-600" : "text-gray-400")} />
      {item.label}
    </Link>
  );
}

function UserInfo({ user }: { user: UserSession }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="h-9 w-9">
        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-gray-900">{user.name}</p>
        <p className="truncate text-xs text-gray-500">{user.email}</p>
      </div>
    </div>
  );
}
