"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Código de convite com botões de copiar e enviar por WhatsApp. */
export function InviteShare({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  }

  function shareWhatsApp() {
    const text = `Oi! Criei nossa carteira compartilhada no PairPocket.\n\nCadastre-se em ${window.location.origin}/register e entre com o código: *${code}*`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <div className="space-y-3">
      <p className="select-all break-all rounded-lg border border-dashed border-indigo-300 bg-indigo-50 px-4 py-3 text-center font-mono text-lg font-bold tracking-widest text-indigo-700">
        {code}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={copy}>
          {copied ? <><Check className="h-4 w-4 text-green-600" /> Copiado!</> : <><Copy className="h-4 w-4" /> Copiar</>}
        </Button>
        <Button variant="outline" className="border-green-300 text-green-700 hover:bg-green-50" onClick={shareWhatsApp}>
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </Button>
      </div>
      {failed && <p role="alert" className="text-sm text-red-600">Não foi possível copiar. Selecione o código e copie manualmente.</p>}
    </div>
  );
}
