"use client";

import { useState } from "react";
import { InviteShare } from "@/components/onboarding/invite-share";
import { AccountCard } from "@/components/settings/account-card";
import { RecoveryCard } from "@/components/settings/recovery-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage, PROFILE_EVENT } from "@/lib/client";
import { useApi } from "@/lib/use-api";
import { getInitials } from "@/lib/utils";
import type { UserSession } from "@/types";

interface Couple {
  inviteCode: string;
  members: { id: string; name: string; email: string }[];
}

export default function SettingsPage() {
  const user = useApi<UserSession>("/api/auth/me");
  const couple = useApi<Couple>("/api/couples");
  const error = user.error ?? couple.error;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
      {error ? (
        <ErrorState message={error} onRetry={() => { user.reload(); couple.reload(); }} />
      ) : !user.data || !couple.data ? (
        <div className="flex h-64 items-center justify-center"><Spinner /></div>
      ) : (
        <>
          <WalletCard couple={couple.data} userId={user.data.id} onChanged={couple.reload} />
          <ProfileCard user={user.data} onSaved={couple.reload} />
          <RecoveryCard hasCode={user.data.hasRecoveryCode} emailRecovery={user.data.emailRecovery} />
          <PasswordCard />
          <AccountCard partnerName={couple.data.members.find((m) => m.id !== user.data?.id)?.name.split(" ")[0]} />
        </>
      )}
    </div>
  );
}

function WalletCard({ couple, userId, onChanged }: { couple: Couple; userId: string; onChanged: () => void }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const isFull = couple.members.length >= 2;

  async function renewCode() {
    setBusy(true);
    try {
      await api("/api/couples/invite", { method: "POST" });
      toast({ title: "Novo código gerado", description: "O código anterior deixou de valer.", variant: "success" });
      onChanged();
    } catch (e) {
      toast({ title: errorMessage(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Carteira</CardTitle>
        <CardDescription>{isFull ? "Vocês dois veem e editam tudo que está aqui." : "Convide seu parceiro(a) para dividir esta carteira."}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <ul className="space-y-3">
          {couple.members.map((m) => (
            <li key={m.id} className="flex items-center gap-3">
              <Avatar><AvatarFallback>{getInitials(m.name)}</AvatarFallback></Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gray-900">{m.name}{m.id === userId && " (você)"}</p>
                <p className="truncate text-xs text-gray-500">{m.email}</p>
              </div>
            </li>
          ))}
        </ul>
        {!isFull && (
          <div className="space-y-2">
            <InviteShare code={couple.inviteCode} />
            <Button variant="ghost" className="w-full" onClick={renewCode} disabled={busy}>Gerar outro código</Button>
          </div>
        )}
        {!isFull && <JoinForm />}
      </CardContent>
    </Card>
  );
}

/** Para quando os dois criaram uma carteira cada um antes de se vincularem. */
function JoinForm() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setJoining(true);
    setError("");
    try {
      await api("/api/couples/join", { method: "POST", body: { inviteCode: code.trim() } });
      // Tudo na tela era da carteira antiga.
      window.location.reload();
    } catch (e) {
      setError(errorMessage(e));
      setJoining(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-1.5 border-t border-gray-100 pt-5" noValidate>
      <Label htmlFor="join-code">Seu par já tem uma carteira?</Label>
      <div className="flex gap-2">
        <Input id="join-code" autoComplete="off" autoCapitalize="characters" maxLength={64} placeholder="Código de convite" value={code} onChange={(e) => setCode(e.target.value)} />
        <Button type="submit" variant="outline" disabled={joining || !code.trim()}>{joining ? "Entrando..." : "Entrar"}</Button>
      </div>
      <p className="text-xs text-gray-500">Esta carteira é descartada. Só funciona se ela não tiver lançamentos.</p>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

function ProfileCard({ user, onSaved }: { user: UserSession; onSaved: () => void }) {
  const { toast } = useToast();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("O nome precisa de ao menos 2 caracteres");
    setSaving(true);
    setError("");
    try {
      await api("/api/auth/me", { method: "PATCH", body: { name: name.trim() } });
      window.dispatchEvent(new Event(PROFILE_EVENT));
      toast({ title: "Nome atualizado!", variant: "success" });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle>Perfil</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Nome</Label>
            <Input id="profile-name" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar nome"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const { toast } = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (next.length < 6) return setError("A nova senha precisa de ao menos 6 caracteres");
    if (next !== confirm) return setError("As senhas não coincidem");
    setSaving(true);
    setError("");
    try {
      await api("/api/auth/password", { method: "POST", body: { currentPassword: current, newPassword: next } });
      toast({ title: "Senha alterada!", description: "Seus outros aparelhos foram desconectados.", variant: "success" });
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const fields = [
    { id: "current-password", label: "Senha atual", value: current, set: setCurrent, autoComplete: "current-password" },
    { id: "new-password", label: "Nova senha", value: next, set: setNext, autoComplete: "new-password" },
    { id: "confirm-password", label: "Confirmar nova senha", value: confirm, set: setConfirm, autoComplete: "new-password" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Senha</CardTitle>
        <CardDescription>Ao trocar, seus outros aparelhos são desconectados.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {fields.map((f) => (
            <div key={f.id} className="space-y-1.5">
              <Label htmlFor={f.id}>{f.label}</Label>
              <Input id={f.id} type="password" maxLength={128} autoComplete={f.autoComplete} value={f.value} onChange={(e) => f.set(e.target.value)} />
            </div>
          ))}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={saving || !current || !next || !confirm}>{saving ? "Salvando..." : "Alterar senha"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
