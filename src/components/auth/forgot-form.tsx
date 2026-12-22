"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { api, errorMessage } from "@/lib/client";

function FormError({ message }: { message: string }) {
  if (!message) return null;
  return <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div>;
}

export function ForgotForm({ emailEnabled }: { emailEnabled: boolean }) {
  const [useCode, setUseCode] = useState(!emailEnabled);
  return (
    <>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Recuperar acesso</h1>
        <p className="mt-1 text-sm text-gray-500">
          {useCode ? "Use o código de recuperação que você guardou ao gerá-lo nas configurações" : "Enviaremos um link para você criar uma nova senha"}
        </p>
      </div>
      {useCode ? <CodeForm /> : <EmailForm />}
      <div className="mt-6 space-y-3 text-center text-sm">
        {emailEnabled && (
          <button type="button" onClick={() => setUseCode(!useCode)} className="font-medium text-indigo-600 hover:underline">
            {useCode ? "Receber um link por e-mail" : "Tenho um código de recuperação"}
          </button>
        )}
        <p><Link href="/login" className="font-medium text-indigo-600 hover:underline">Voltar para o login</Link></p>
      </div>
    </>
  );
}

function EmailForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return setError("Informe o e-mail");
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/forgot", { method: "POST", body: { email } });
      setSent(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
        Se houver uma conta com esse e-mail, o link chega em instantes. Confira também o spam.
      </p>
    );
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" type="email" autoComplete="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <FormError message={error} />
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Enviando..." : "Enviar link"}</Button>
    </form>
  );
}

function CodeForm() {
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
      <FormError message={error} />
      <Button type="submit" className="w-full" disabled={saving}>{saving ? "Salvando..." : "Trocar senha e entrar"}</Button>
    </form>
  );
}
