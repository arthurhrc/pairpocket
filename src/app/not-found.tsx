import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-sm font-semibold text-indigo-600">Erro 404</p>
      <h1 className="text-2xl font-bold text-gray-900">Página não encontrada</h1>
      <p className="text-gray-500">O endereço pode ter mudado ou nunca ter existido.</p>
      <Button asChild><Link href="/">Voltar para o início</Link></Button>
    </main>
  );
}
