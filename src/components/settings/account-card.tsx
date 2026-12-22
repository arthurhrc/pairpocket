"use client";

import { useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage } from "@/lib/client";

export function AccountCard({ partnerName }: { partnerName?: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function close() {
    setOpen(false);
    setPassword("");
    setError("");
  }

  async function confirmDelete() {
    setError("");
    try {
      await api("/api/account", { method: "DELETE", body: { password } });
      window.location.replace("/");
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Seus dados</CardTitle>
        <CardDescription>
          Veja como cuidamos deles na <Link href="/privacidade" className="font-medium text-indigo-600 hover:underline">política de privacidade</Link>.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" className="h-11" asChild>
          <a href="/api/account" download><Download className="h-4 w-4" /> Baixar meus dados</a>
        </Button>
        <Button variant="outline" className="h-11 border-red-200 text-red-600 hover:bg-red-50" onClick={() => setOpen(true)}>
          Excluir minha conta
        </Button>
      </CardContent>

      <ConfirmDialog
        open={open}
        onClose={close}
        onConfirm={confirmDelete}
        title="Excluir minha conta"
        description={
          partnerName
            ? `Seu nome, e-mail e senha são apagados. Os lançamentos da carteira continuam com ${partnerName}, sem o seu nome. Não dá para desfazer.`
            : "Sua conta e todos os lançamentos, orçamentos e metas da carteira são apagados. Não dá para desfazer."
        }
        confirmLabel="Excluir conta"
        confirmDisabled={!password}
      >
        <div className="space-y-1.5">
          <Label htmlFor="delete-password">Confirme sua senha</Label>
          <Input id="delete-password" type="password" autoComplete="current-password" maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>
      </ConfirmDialog>
    </Card>
  );
}
