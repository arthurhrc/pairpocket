"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage } from "@/lib/client";

/** Destino do link enviado por e-mail. O token vem depois do # do endereço. */
export default function ResetPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = window.location.hash.slice(1);
    if (!token) return setError("Este link está incompleto. Abra de novo o link do e-mail.");
    if (password.length < 6) return setError("A nova senha precisa de ao menos 6 caracteres");
    setSaving(true);
    setError("");
    try {
      await api("/api/auth/reset", { method: "POST", body: { token, newPassword: password } });
      toast({ title: "Senha alterada!", description: "Seus outros aparelhos foram desconectados.", variant: "success" });
      router.replace("/dashboard");
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Criar nova senha</h1>
        <p className="mt-1 text-sm text-gray-500">Ao salvar, seus outros aparelhos são desconectados</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">Nova senha</Label>
          <Input id="new-password" type="password" autoComplete="new-password" maxLength={128} placeholder="Mínimo 6 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Button type="submit" className="w-full" disabled={saving}>{saving ? "Salvando..." : "Salvar e entrar"}</Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/forgot" className="font-medium text-indigo-600 hover:underline">Pedir outro link</Link>
      </p>
    </>
  );
}
