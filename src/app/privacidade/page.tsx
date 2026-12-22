import type { Metadata } from "next";
import Link from "next/link";
import { isEmailEnabled } from "@/lib/email";

export const metadata: Metadata = {
  title: "Política de Privacidade | PairPocket",
  description: "Quais dados o PairPocket guarda, para quê e como apagá-los.",
};

const link = "font-medium text-indigo-600 hover:underline";

export default function PrivacyPage() {
  const sections: { title: string; items: React.ReactNode[] }[] = [
    {
      title: "O que guardamos",
      items: [
        "Da conta: nome, e-mail e senha. A senha é guardada de um jeito que ninguém consegue ler.",
        "Da carteira: lançamentos, categorias, orçamentos, metas e acertos que vocês registram. Não pedimos dados de banco nem de cartão.",
        "Para segurança: tentativas de login, identificadas por um código gerado a partir do endereço IP, e registros técnicos de erros, por até 30 dias.",
      ],
    },
    {
      title: "Para que usamos",
      items: [
        "Só para o app funcionar: mostrar suas finanças, proteger sua conta e corrigir falhas.",
        "Não vendemos seus dados, não mostramos anúncios e não usamos ferramentas de rastreamento.",
        "Usamos um cookie, necessário para manter você conectado. O navegador também guarda quais avisos você dispensou.",
      ],
    },
    {
      title: "Quem tem acesso",
      items: [
        "A pessoa que divide a carteira com você vê e edita tudo que está nela, além do seu nome e e-mail.",
        <>
          Empresas que hospedam o app: Vercel (site) e Neon (banco de dados){isEmailEnabled() && ", e Resend (envio de e-mails)"}. Os servidores
          podem ficar fora do Brasil, e essas empresas mantêm registros técnicos de acesso próprios.
        </>,
        "Quem mantém o app tem acesso ao banco de dados, usado apenas para manutenção e suporte.",
      ],
    },
    {
      title: "Seus direitos",
      items: [
        <>Em <Link href="/settings" className={link}>Configurações</Link> você corrige seu nome, baixa uma cópia dos seus dados e exclui sua conta, na hora.</>,
        "Ao excluir, seu nome, e-mail e senha são apagados. Se a carteira continua com outra pessoa, os lançamentos ficam para ela, sem o seu nome. Se não, tudo é apagado.",
        "Dados excluídos podem continuar por um tempo em cópias de segurança, usadas apenas para recuperar o sistema.",
      ],
    },
    {
      title: "Contato",
      items: [
        <>
          O PairPocket é um projeto pessoal de Arthur Carvalho, responsável pelos dados. Fale por{" "}
          <a href="https://github.com/arthurhrc" target="_blank" rel="noopener noreferrer" className={link}>github.com/arthurhrc</a>.
        </>,
        "Se esta política mudar, a data abaixo é atualizada.",
      ],
    },
  ];

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-12">
      <Link href="/" className={`${link} text-sm`}>← PairPocket</Link>
      <h1 className="mt-6 text-3xl font-bold text-gray-900">Política de Privacidade</h1>
      <p className="mt-2 text-gray-600">O que acontece com os seus dados, em linguagem simples.</p>
      {sections.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-gray-700">
            {section.items.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </section>
      ))}
      <p className="mt-10 text-sm text-gray-500">Atualizada em 22 de dezembro de 2026.</p>
    </main>
  );
}
