"use client";

import { useState } from "react";
import { Check, Users, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage } from "@/lib/client";
import { InviteShare } from "./invite-share";

type Step = "choose" | "create" | "join" | "done";

interface Props {
  onComplete: () => void;
}

export function CoupleOnboarding({ onComplete }: Props) {
  const [step, setStep] = useState<Step>("choose");
  const [inviteCode, setInviteCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    setLoading(true);
    setError("");
    try {
      const data = await api<{ inviteCode: string }>("/api/couples", { method: "POST" });
      setInviteCode(data.inviteCode);
      setStep("create");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!joinCode.trim()) return;
    setLoading(true);
    setError("");
    try {
      await api("/api/couples/join", { method: "POST", body: { inviteCode: joinCode.trim() } });
      setStep("done");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  const steps = ["Criar ou entrar", "Configurar", "Pronto!"];
  const stepIndex = step === "choose" ? 0 : step === "done" ? 2 : 1;

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        {/* Progress */}
        <div className="flex items-center gap-2">
          {steps.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-2">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                  i < stepIndex
                    ? "bg-indigo-600 text-white"
                    : i === stepIndex
                    ? "border-2 border-indigo-600 text-indigo-600"
                    : "border-2 border-gray-200 text-gray-300"
                }`}
              >
                {i < stepIndex ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </div>
              <span className={`text-xs ${i === stepIndex ? "font-semibold text-gray-800" : "text-gray-400"}`}>
                {s}
              </span>
              {i < steps.length - 1 && <div className="h-px flex-1 bg-gray-200" />}
            </div>
          ))}
        </div>

        {/* Step: choose */}
        {step === "choose" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-600" />
                Vincule seu parceiro(a)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-gray-500">
                Para começar, crie uma carteira compartilhada ou entre em uma existente.
              </p>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button className="w-full" onClick={handleCreate} disabled={loading}>
                {loading ? "Criando..." : "Criar nova carteira"}
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setStep("join")}>
                Entrar com código de convite
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step: join */}
        {step === "join" && (
          <Card>
            <CardHeader>
              <CardTitle>Entrar com código</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-500">
                Peça ao seu parceiro(a) o código de convite da carteira.
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="join-code">Código de convite</Label>
                <Input
                  id="join-code"
                  placeholder="Ex: ABCD2345"
                  autoCapitalize="characters"
                  autoComplete="off"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  autoFocus
                />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep("choose")}>Voltar</Button>
                <Button className="flex-1" onClick={handleJoin} disabled={loading || !joinCode.trim()}>
                  {loading ? "Entrando..." : "Entrar"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step: created — share code */}
        {step === "create" && (
          <Card>
            <CardHeader>
              <CardTitle>Carteira criada!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-500">
                Compartilhe o código abaixo com seu parceiro(a) para que ele(a) possa entrar.
              </p>
              <InviteShare code={inviteCode} />
              <p className="text-xs text-gray-500">
                Seu parceiro(a) pode entrar em &ldquo;Entrar com código de convite&rdquo; depois de criar a conta.
              </p>
              <Button className="w-full" onClick={() => setStep("done")}>
                Continuar <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step: done */}
        {step === "done" && (
          <Card>
            <CardContent className="py-8 space-y-6">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                  <Check className="h-8 w-8 text-green-600" />
                </div>
                <p className="text-lg font-bold text-gray-900">Tudo pronto!</p>
                <p className="text-sm text-gray-500">
                  {inviteCode ? "Sua carteira está criada." : "Vocês estão conectados."} Aqui estão os próximos passos:
                </p>
              </div>
              <ul className="space-y-3">
                {[
                  { icon: "💸", title: "Registre sua primeira transação", desc: "Anote uma despesa ou receita recente." },
                  { icon: "🎯", title: "Defina uma meta financeira", desc: "Ex: viagem, reserva de emergência." },
                  { icon: "📊", title: "Explore o dashboard", desc: "Veja gráficos e insights em tempo real." },
                ].map((item) => (
                  <li key={item.title} className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
                    <span className="text-xl shrink-0">{item.icon}</span>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{item.title}</p>
                      <p className="text-xs text-gray-500">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <Button className="w-full" onClick={onComplete}>
                Ir para o dashboard <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
