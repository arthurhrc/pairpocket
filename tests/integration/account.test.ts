import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const jar = vi.hoisted(() => new Map<string, string>());
const background = vi.hoisted(() => [] as Promise<unknown>[]);
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (task: () => Promise<unknown>) => void background.push(task()),
}));

import { DELETE as deleteAccount, GET as exportAccount } from "@/app/api/account/route";
import { POST as forgot } from "@/app/api/auth/forgot/route";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as reset } from "@/app/api/auth/reset/route";
import { GET as listCategories } from "@/app/api/categories/route";
import { POST as reportClientError } from "@/app/api/client-error/route";
import { POST as joinCouple } from "@/app/api/couples/join/route";
import { GET as getCouple, POST as createCouple } from "@/app/api/couples/route";
import { GET as dashboard } from "@/app/api/dashboard/route";
import { GET as health } from "@/app/api/health/route";
import { GET as listRecurring, POST as launchRecurring } from "@/app/api/recurring/route";
import { POST as paySettlement } from "@/app/api/settlements/route";
import { PATCH as patchTx } from "@/app/api/transactions/[id]/route";
import { GET as listTx, POST as createTx } from "@/app/api/transactions/route";
import { recordError } from "@/lib/error-log";
import { prisma } from "@/lib/prisma";

type Handler = (req: NextRequest, ctx: { params: Promise<never> }) => Promise<Response>;

let ip = 0;
async function call(handler: unknown, options: { body?: unknown; query?: string; id?: string; as?: string } = {}) {
  if (options.as !== undefined) jar.set("session_token", options.as);
  const req = new NextRequest(`http://localhost/api${options.query ? `?${options.query}` : ""}`, {
    method: options.body === undefined ? "GET" : "POST",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    headers: { "x-forwarded-for": `10.1.0.${ip++}` },
  });
  const res = await (handler as Handler)(req, { params: Promise.resolve({ id: options.id } as never) });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
}

async function newUser(name: string) {
  jar.clear();
  const body = { name: `${name} Teste`, email: `${name.toLowerCase()}@teste.com`, password: "segredo1" };
  expect((await call(register, { body })).status).toBe(201);
  return jar.get("session_token")!;
}

/** Ana e Bia na mesma carteira, com uma despesa dividida de Ana em maio de 2026. */
async function pair() {
  const ana = await newUser("Ana");
  const { inviteCode } = (await call(createCouple, { body: {}, as: ana })).data;
  const categoryId = (await call(listCategories, { as: ana })).data[0].id as string;
  const bia = await newUser("Bia");
  await call(joinCouple, { as: bia, body: { inviteCode } });
  const body = { type: "expense", amount: 1000, description: "Aluguel", date: "2026-05-10", categoryId, splitRatio: 0.5, isRecurring: true };
  const tx = (await call(createTx, { as: ana, body })).data;
  return { ana, bia, inviteCode, categoryId, txId: tx.id as string };
}

const remove = (as: string, password = "segredo1") => call(deleteAccount, { as, body: { password } });

describe.skipIf(!process.env.TEST_DATABASE_URL)("conta, e-mail e erros", () => {
  beforeEach(async () => {
    jar.clear();
    background.length = 0;
    await prisma.rateLimit.deleteMany();
    await prisma.errorLog.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.budget.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
    await prisma.couple.deleteMany();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("excluir a conta exige a senha e apaga tudo quando não sobra ninguém", async () => {
    const other = await newUser("Caio");
    await call(createCouple, { body: {}, as: other });
    const ana = await newUser("Ana");
    await call(createCouple, { body: {}, as: ana });
    const categoryId = (await call(listCategories, { as: ana })).data[0].id;
    await call(createTx, { body: { type: "expense", amount: 1, description: "Mercado", date: "2026-05-10", categoryId } });

    expect((await remove(ana, "errada")).status).toBe(400);
    expect(await prisma.user.count()).toBe(2);

    expect((await remove(ana)).status).toBe(204);
    expect((await call(me, { as: ana })).status).toBe(401);
    expect(await prisma.transaction.count()).toBe(0);
    // A carteira de outra pessoa continua inteira.
    expect(await prisma.couple.count()).toBe(1);
    expect(await prisma.category.count()).toBe(11);
    expect((await call(me, { as: other })).status).toBe(200);
  });

  it("quem fica na carteira mantém os lançamentos, sem os dados de quem saiu", async () => {
    const { ana, bia, inviteCode, categoryId, txId } = await pair();
    await call(paySettlement, { as: bia, body: { month: "2026-05", amount: 500 } });
    expect((await remove(ana)).status).toBe(204);

    const gone = await prisma.user.findFirstOrThrow({ where: { name: "Ex-membro" } });
    expect(JSON.stringify(gone)).not.toMatch(/ana@teste|Ana Teste/);
    expect((await call(login, { body: { email: "ana@teste.com", password: "segredo1" } })).status).toBe(401);
    expect((await call(login, { body: { email: gone.email, password: "x" } })).status).toBe(401);

    const list = await call(listTx, { as: bia, query: "month=2026-05" });
    expect(list.data).toMatchObject({ total: 1, data: [{ user: { name: "Ex-membro" } }] });
    expect((await call(dashboard, { query: "month=2026-05" })).data).toMatchObject({ totalExpense: 1000, settlement: null });

    // Editar e relançar um item de quem saiu continua possível.
    expect((await call(patchTx, { id: txId, body: { description: "Aluguel novo", splitRatio: 0.5 } })).status).toBe(200);
    const [pending] = (await call(listRecurring, { query: "month=2026-06" })).data;
    await call(launchRecurring, { body: { month: "2026-06", ids: [pending.id] } });
    expect((await call(listTx, { query: "month=2026-06" })).data.data[0].user.name).toBe("Bia Teste");

    // O convite antigo morreu; com o novo, a próxima pessoa não herda a dívida nem os pagamentos.
    const caio = await newUser("Caio");
    expect((await call(joinCouple, { as: caio, body: { inviteCode } })).status).toBe(404);
    const renewed = (await call(getCouple, { as: bia })).data.inviteCode;
    expect((await call(joinCouple, { as: caio, body: { inviteCode: renewed } })).status).toBe(200);
    const { settlement } = (await call(dashboard, { query: "month=2026-05" })).data;
    expect(settlement).toMatchObject({ transfer: null, payments: [] });
    expect(categoryId).toBeTruthy();
  });

  it("quando o último sai, não sobra nem o registro anônimo", async () => {
    const { ana, bia } = await pair();
    await remove(ana);
    expect((await remove(bia)).status).toBe(204);
    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.couple.count()).toBe(0);
    expect(await prisma.transaction.count()).toBe(0);
  });

  it("se os dois saem juntos, os dados não ficam órfãos", async () => {
    const { ana, bia } = await pair();
    const first = remove(ana);
    await new Promise((r) => setTimeout(r, 0));
    const results = [await first, await remove(bia)].map((r) => r.status);
    expect(results).toEqual([204, 204]);
    expect(await prisma.couple.count()).toBe(0);
  });

  it("exporta os dados da pessoa sem senha nem dados internos", async () => {
    const { ana } = await pair();
    const { data } = await call(exportAccount, { as: ana });
    expect(data).toMatchObject({
      conta: { name: "Ana Teste", email: "ana@teste.com" },
      carteira: { transactions: [{ description: "Aluguel", amount: 1000, date: "2026-05-10" }] },
    });
    expect(JSON.stringify(data)).not.toMatch(/\$2[aby]\$|password|inviteCode|bia@teste/i);
  });

  describe("link de nova senha", () => {
    const sent: { to: string; text: string }[] = [];
    beforeEach(() => {
      sent.length = 0;
      vi.stubEnv("RESEND_API_KEY", "teste");
      vi.stubEnv("EMAIL_FROM", "PairPocket <x@teste.com>");
      vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "pairpocket.vercel.app");
      vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
        sent.push(JSON.parse(init.body));
        return new Response("{}");
      });
    });
    const ask = async (email: string) => {
      const res = await call(forgot, { body: { email } });
      await Promise.all(background);
      return res;
    };
    const tokenOf = (mail: { text: string }) => /https:\/\/pairpocket\.vercel\.app\/reset#([0-9a-f]{64})/.exec(mail.text)![1];

    it("troca a senha uma vez só e encerra as sessões", async () => {
      const old = await newUser("Ana");
      expect((await ask("Ana@teste.com")).status).toBe(200);
      const token = tokenOf(sent[0]);
      expect(JSON.stringify(await prisma.passwordResetToken.findMany())).not.toContain(token);

      const use = () => call(reset, { body: { token, newPassword: "segredo2" } });
      expect((await Promise.all([use(), use()])).map((r) => r.status).sort()).toEqual([200, 400]);
      expect((await call(me, { as: old })).status).toBe(401);
      expect((await call(login, { body: { email: "ana@teste.com", password: "segredo2" } })).status).toBe(200);
    });

    it("responde igual para e-mail sem conta e não envia nada", async () => {
      await newUser("Ana");
      const existing = await ask("ana@teste.com");
      const missing = await ask("ninguem@teste.com");
      expect(missing).toEqual(existing);
      expect(sent).toHaveLength(1);
    });

    it("recusa link vencido ou substituído por um mais novo", async () => {
      await newUser("Ana");
      await ask("ana@teste.com");
      await ask("ana@teste.com");
      const [first, second] = sent.map(tokenOf);
      expect((await call(reset, { body: { token: first, newPassword: "segredo2" } })).status).toBe(400);
      await prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      expect((await call(reset, { body: { token: second, newPassword: "segredo2" } })).status).toBe(400);
    });

    it("limita os pedidos por e-mail, mesmo vindos de lugares diferentes", async () => {
      const statuses = [];
      for (let i = 0; i < 4; i++) statuses.push((await ask("ana@teste.com")).status);
      expect(statuses).toEqual([200, 200, 200, 429]);
    });

    it("fica indisponível sem a configuração", async () => {
      vi.stubEnv("RESEND_API_KEY", "");
      expect((await ask("ana@teste.com")).status).toBe(404);
      expect(sent).toHaveLength(0);
    });
  });

  describe("registro de erros", () => {
    it("agrupa repetidos, sem guardar ids, e-mails nem dados de consulta", async () => {
      expect((await call(health)).data).toEqual({ database: true, recentErrors: 0 });
      const id = "cmxyvf46u0004f9frxyxdjn1r";
      await recordError("server", `/api/transactions/${id}?q=segredo`, new Error("Falhou para ana@teste.com"));
      await recordError("server", "/api/transactions/cmxyvf4du000cf9fr3rypsoxd", new Error("Falhou para bia@teste.com"));
      const invalid = await prisma.user.findFirst({ where: { nope: "dado privado" } as never }).catch((e) => e);
      vi.spyOn(console, "error").mockImplementation(() => {});
      await recordError("server", "/x", invalid);

      const logs = await prisma.errorLog.findMany({ orderBy: { count: "desc" } });
      expect(logs).toMatchObject([
        { count: 2, path: "/api/transactions/:id", message: "Error: Falhou para <e-mail>" },
        { count: 1, message: "PrismaClientValidationError" },
      ]);
      expect((await call(health)).data.recentErrors).toBe(2);
    });

    it("esquece erros antigos e aceita os do navegador", async () => {
      await recordError("server", "/velho", new Error("velho"));
      await prisma.errorLog.updateMany({ data: { lastSeenAt: new Date(Date.now() - 40 * 86_400_000) } });
      expect((await call(reportClientError, { body: { path: "/dashboard", message: "quebrou" } })).status).toBe(204);
      expect((await call(reportClientError, { body: { path: "http://x", message: "x" } })).status).toBe(400);
      expect(await prisma.errorLog.findMany()).toMatchObject([{ source: "client", path: "/dashboard" }]);
    });
  });
});
