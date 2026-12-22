"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage } from "@/lib/client";

export default function ForgotPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !code.trim()) return setError("Preencha o e-mail e o código");
    if (password.length < 6) return setError("A nova senha precisa de ao menos 6 caracteres");
    setSaving(true);
    setError("");
    try {
      await api("/api/auth/reset", { method: "POST", body: { email, code, newPassword: password } });
      toast({ title: "Senha alterada!", description: "O código usado não vale mais. Gere outro nas configurações.", variant: "success" });
      router.push("/settings");
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Recuperar acesso</h1>
        <p className="mt-1 text-sm text-gray-500">Use o código de recuperação que você guardou ao gerá-lo nas configurações</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="code">Código de recuperação</Label>
          <Input id="code" autoComplete="off" autoCapitalize="characters" maxLength={64} placeholder="XXXXX-XXXXX-XXXXX-XXXXX" className="font-mono" value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">Nova senha</Label>
          <Input id="new-password" type="password" autoComplete="new-password" maxLength={128} placeholder="Mínimo 6 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Button type="submit" className="w-full" disabled={saving}>{saving ? "Salvando..." : "Trocar senha e entrar"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">Voltar para o login</Link>
      </p>
    </>
  );
}
