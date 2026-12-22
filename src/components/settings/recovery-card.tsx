"use client";

import { useState } from "react";
import { CheckCircle2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage, MUTATION_EVENT } from "@/lib/client";

export function RecoveryCard({ hasCode, emailRecovery }: { hasCode: boolean; emailRecovery: boolean }) {
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = hasCode || code !== "";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api<{ code: string }>("/api/auth/recovery-code", { method: "POST", body: { password } });
      setCode(result.code);
      setPassword("");
      window.dispatchEvent(new Event(MUTATION_EVENT));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      toast({ title: "Código copiado!", variant: "success" });
    } catch {
      toast({ title: "Não foi possível copiar. Selecione o código e copie manualmente.", variant: "destructive" });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Código de recuperação</CardTitle>
        <CardDescription>
          {emailRecovery ? "Troca a senha esquecida mesmo sem acesso ao seu e-mail." : "É a única forma de voltar a entrar se você esquecer a senha."} Guarde em um lugar seguro, fora deste aparelho.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {code ? (
          <div className="space-y-3">
            <p className="select-all break-all rounded-lg border border-dashed border-indigo-300 bg-indigo-50 px-4 py-3 text-center font-mono font-bold tracking-wider text-indigo-700">
              {code}
            </p>
            <p className="text-sm font-medium text-amber-700">Anote agora: ele não será mostrado de novo.</p>
            <Button variant="outline" onClick={copy}><Copy className="h-4 w-4" /> Copiar código</Button>
          </div>
        ) : (
          <>
            {active && (
              <p className="flex items-center gap-2 text-sm font-medium text-green-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> Você já tem um código. Gerar outro invalida o atual.
              </p>
            )}
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="recovery-password">Confirme sua senha</Label>
                <Input id="recovery-password" type="password" autoComplete="current-password" maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <Button type="submit" disabled={busy || !password}>{busy ? "Gerando..." : active ? "Gerar outro código" : "Gerar código"}</Button>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}
