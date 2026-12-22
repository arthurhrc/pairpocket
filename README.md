# PairPocket 💕

Sistema de controle financeiro para casais. Gerencie receitas, despesas e metas de economia juntos, de forma simples e transparente.

**Demo em produção:** [pairpocket.arthurcarvalho.dev](https://pairpocket.arthurcarvalho.dev)

## Features

### Finanças compartilhadas
- **Carteira compartilhada** — saldo unificado do casal com visibilidade individual
- **Divisão de despesas** — meio a meio, proporcional à renda ou personalizada, com o acerto do mês mostrando quem deve a quem e registro do que já foi pago
- **Orçamentos por categoria** — limite mensal com aviso a partir de 80%
- **Recorrentes** — o app avisa o que falta lançar no mês e lança tudo de uma vez
- **Metas de economia** — meta mensal com previsão baseada nos últimos meses
- **Categorias personalizáveis** — ao excluir uma em uso, os lançamentos são movidos para outra

### Análise e insights
- **Gráficos** — despesas por categoria e histórico de 6 meses
- **Comparativo mês a mês** — receitas, despesas e saldo com variação percentual
- **Score de saúde financeira** — pontuação de 0 a 100 baseada em economia e tendência
- **Notificações in-app** — orçamentos, recorrentes pendentes e metas
- **Exportação CSV** — respeita os filtros aplicados na tela

### Segurança
- **Isolamento por carteira** — toda rota filtra pelo casal da sessão
- **Sessões** — cookie `httpOnly`, e trocar a senha derruba os outros aparelhos
- **Código de recuperação** — de uso único e guardado só como hash, para trocar a senha esquecida sem depender de e-mail
- **Dados pessoais** — política de privacidade, exportação e exclusão da conta pelo próprio usuário
- **Validação com Zod** — em todos os endpoints, com limite de 16 KB por requisição
- **Verificação de origem** — nas requisições que alteram dados
- **Rate limiting** — em login, cadastro, convite e troca de senha, contado no banco para valer em todas as instâncias

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js 16 (App Router) + TypeScript |
| UI | Tailwind CSS + Radix UI |
| Gráficos | Recharts |
| Backend | Next.js Route Handlers |
| Banco de dados | Prisma + PostgreSQL (Neon) |
| Deploy | Vercel |
| Testes | Vitest, com integração em PostgreSQL real |
| CI | GitHub Actions |

## Rodando localmente

```bash
# 1. Clone o repositório
git clone https://github.com/arthurhrc/pairpocket.git
cd pairpocket

# 2. Instale as dependências
yarn install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# Edite .env com sua DATABASE_URL do Neon (neon.tech)

# 4. Sincronize o banco de dados
yarn prisma migrate deploy
yarn db:seed # opcional: recria o casal demo (não roda se houver outros usuários)

# 5. Inicie o servidor
yarn dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

## Credenciais de demonstração

| Usuário | E-mail | Senha |
|---|---|---|
| Ana Silva | ana@demo.com | demo123 |
| Carlos Oliveira | carlos@demo.com | demo123 |

## Monitoramento

O fluxo [Monitor](.github/workflows/monitor.yml) consulta `/api/health` de hora em hora. Se o site ou o banco caírem, ou se houver erro recente, ele falha e o GitHub avisa por e-mail. Os erros ficam agrupados na tabela `ErrorLog` por 30 dias:

```sql
SELECT "lastSeenAt", "count", "source", "path", "message" FROM "ErrorLog" ORDER BY "lastSeenAt" DESC;
```

O GitHub pausa agendamentos em repositórios sem atividade por 60 dias. Para reativar, use a aba Actions.

## Deploy

O build roda `scripts/vercel-build.mjs`:

- **Produção** aplica as migrações em `DATABASE_URL`.
- **Preview** usa um banco descartável, definido em `PREVIEW_DATABASE_URL` e `PREVIEW_DIRECT_URL`, com a conta demo. Sem ele o build falha, para nunca tocar nos dados de produção.
- **Desenvolvimento** (`vercel env pull`) recebe um terceiro banco. Os usuários de preview e desenvolvimento não têm permissão no banco de produção.

Para enviar o link de nova senha por e-mail, defina `RESEND_API_KEY` e `EMAIL_FROM` em produção, com um domínio verificado no Resend.

## Estrutura do projeto

```text
src/
├── app/
│   ├── (auth)/        # Login e cadastro
│   ├── (dashboard)/   # Dashboard, transações, orçamentos, metas, categorias, configurações
│   └── api/           # Route Handlers
├── components/        # Componentes por área, e os de base em ui/
├── lib/
│   ├── api.ts         # Sessão, validação e erros comuns a todas as rotas
│   ├── dates.ts       # Regras de data (dia em UTC, "hoje" no fuso do Brasil)
│   ├── money.ts       # Valores em centavos inteiros: leitura e formatação
│   ├── finance.ts     # Totais, médias e previsões
│   └── settlement.ts  # Divisão de despesas e acerto
└── proxy.ts           # Proteção de páginas e verificação de origem
tests/
├── unit/
└── integration/       # Rotas da API contra um banco de teste
```

## Testes

```bash
yarn test        # Unitários
yarn lint
yarn typecheck

# Integração: use um banco descartável, ele é limpo a cada teste
export TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pairpocket_test"
DATABASE_URL=$TEST_DATABASE_URL DIRECT_URL=$TEST_DATABASE_URL yarn prisma migrate deploy
yarn test
```

---

Desenvolvido por Arthur Carvalho como projeto de portfólio full stack.
