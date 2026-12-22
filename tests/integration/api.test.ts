import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));

import { POST as login } from "@/app/api/auth/login/route";
import { GET as me, PATCH as updateMe } from "@/app/api/auth/me/route";
import { POST as changePassword } from "@/app/api/auth/password/route";
import { POST as createRecovery } from "@/app/api/auth/recovery-code/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as resetPassword } from "@/app/api/auth/reset/route";
import { DELETE as deleteBudget } from "@/app/api/budgets/[id]/route";
import { POST as copyBudgets } from "@/app/api/budgets/copy/route";
import { GET as listBudgets, POST as saveBudget } from "@/app/api/budgets/route";
import { DELETE as deleteCategory } from "@/app/api/categories/[id]/route";
import { GET as listCategories, POST as createCategory } from "@/app/api/categories/route";
import { POST as renewInvite } from "@/app/api/couples/invite/route";
import { POST as joinCouple } from "@/app/api/couples/join/route";
import { GET as getCouple, POST as createCouple } from "@/app/api/couples/route";
import { GET as dashboard } from "@/app/api/dashboard/route";
import { GET as listRecurring, POST as launchRecurring } from "@/app/api/recurring/route";
import { DELETE as undoPayment } from "@/app/api/settlements/[id]/route";
import { POST as paySettlement } from "@/app/api/settlements/route";
import { DELETE as deleteTx, PATCH as patchTx } from "@/app/api/transactions/[id]/route";
import { GET as listTx, POST as createTx } from "@/app/api/transactions/route";
import { getCurrentMonth, shiftMonth, todayISO } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

type Handler = (req: NextRequest, ctx: { params: Promise<never> }) => Promise<Response>;

let ip = 0;
async function call(handler: unknown, options: { body?: unknown; query?: string; id?: string; as?: string; ip?: string } = {}) {
  if (options.as !== undefined) jar.set("session_token", options.as);
  const req = new NextRequest(`http://localhost/api${options.query ? `?${options.query}` : ""}`, {
    method: options.body === undefined ? "GET" : "POST",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    // Um IP por chamada, para o rate limit não interferir entre os testes.
    headers: { "x-forwarded-for": options.ip ?? `10.0.0.${ip++}` },
  });
  const res = await (handler as Handler)(req, { params: Promise.resolve({ id: options.id } as never) });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
}

async function newUser(email: string) {
  jar.clear();
  const res = await call(register, { body: { name: "Pessoa Teste", email, password: "segredo1" } });
  expect(res.status).toBe(201);
  return jar.get("session_token")!;
}

async function newWallet(email: string) {
  const token = await newUser(email);
  const { data } = await call(createCouple, { body: {}, as: token });
  const { data: categories } = await call(listCategories, { as: token });
  return { token, inviteCode: data.inviteCode as string, categories: categories as { id: string; name: string }[] };
}

const tx = (categoryId: string, extra: object = {}) => ({
  type: "expense", amount: 100, description: "Mercado", date: "2026-05-31", categoryId, ...extra,
});

describe.skipIf(!process.env.TEST_DATABASE_URL)("API", () => {
  beforeEach(async () => {
    jar.clear();
    await prisma.rateLimit.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.budget.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
    await prisma.couple.deleteMany();
  });

  it("login ignora maiúsculas e espaços no e-mail", async () => {
    await newUser("ana@teste.com");
    const ok = await call(login, { body: { email: " Ana@Teste.com ", password: "segredo1" } });
    expect(ok.status).toBe(200);
    const wrong = await call(login, { body: { email: "ana@teste.com", password: "errada" } });
    expect(wrong.status).toBe(401);
  });

  it("recusa e-mail duplicado", async () => {
    await newUser("ana@teste.com");
    const res = await call(register, { body: { name: "Outra", email: "ANA@teste.com", password: "segredo1" } });
    expect(res.status).toBe(409);
  });

  it("exige sessão", async () => {
    expect((await call(listTx)).status).toBe(401);
  });

  it("cria, edita, lista e exclui transação", async () => {
    const { token, categories } = await newWallet("ana@teste.com");
    const created = await call(createTx, { as: token, body: tx(categories[0].id) });
    expect(created.status).toBe(201);

    const patched = await call(patchTx, { id: created.data.id, body: { amount: 5556, isRecurring: true } });
    expect(patched.data).toMatchObject({ amount: 5556, isRecurring: true, description: "Mercado" });

    // O último dia do mês pertence ao próprio mês, em qualquer fuso.
    expect((await call(listTx, { query: "month=2026-05" })).data.total).toBe(1);
    expect((await call(listTx, { query: "month=2026-06" })).data.total).toBe(0);
    expect((await call(listTx, { query: "month=2026-05&q=merc" })).data.total).toBe(1);

    expect((await call(deleteTx, { id: created.data.id })).status).toBe(200);
    expect((await call(deleteTx, { id: created.data.id })).status).toBe(404);
  });

  it("rejeita transação inválida", async () => {
    const { token, categories } = await newWallet("ana@teste.com");
    for (const extra of [{ amount: 0 }, { amount: 55.5 }, { amount: 2_000_000_001 }, { date: "2026-02-31" }, { description: "<b></b>" }, { categoryId: "x" }]) {
      const res = await call(createTx, { as: token, body: tx(categories[0].id, extra) });
      expect(res.status, JSON.stringify(extra)).toBe(400);
    }
  });

  it("pagina sem repetir nem pular itens", async () => {
    const { token, categories } = await newWallet("ana@teste.com");
    for (let i = 0; i < 60; i++) await call(createTx, { as: token, body: tx(categories[0].id) });
    const first = await call(listTx, { query: "month=2026-05&page=0" });
    const second = await call(listTx, { query: "month=2026-05&page=1" });
    const ids = [...first.data.data, ...second.data.data].map((t: { id: string }) => t.id);
    expect(new Set(ids).size).toBe(60);
    expect(second.data.hasMore).toBe(false);
  });

  it("isola os dados entre carteiras", async () => {
    const a = await newWallet("ana@teste.com");
    const b = await newWallet("bia@teste.com");
    const { data } = await call(createTx, { as: a.token, body: tx(a.categories[0].id) });

    expect((await call(patchTx, { as: b.token, id: data.id, body: { amount: 1 } })).status).toBe(404);
    expect((await call(deleteTx, { as: b.token, id: data.id })).status).toBe(404);
    expect((await call(createTx, { as: b.token, body: tx(a.categories[0].id) })).status).toBe(400);
    expect((await call(deleteCategory, { as: b.token, id: a.categories[0].id })).status).toBe(404);
  });

  it("excluir categoria em uso exige destino e move os lançamentos", async () => {
    const { token, categories } = await newWallet("ana@teste.com");
    const [from, to] = categories;
    await call(createTx, { as: token, body: tx(from.id) });

    expect((await call(deleteCategory, { id: from.id })).status).toBe(409);
    expect((await call(deleteCategory, { id: from.id, query: `moveTo=${from.id}` })).status).toBe(400);
    expect((await call(deleteCategory, { id: from.id, query: `moveTo=${to.id}` })).status).toBe(204);
    expect((await call(listTx, { query: `categoryId=${to.id}` })).data.total).toBe(1);
  });

  it("recusa categoria com nome repetido", async () => {
    const { token } = await newWallet("ana@teste.com");
    const res = await call(createCategory, { as: token, body: { name: "Lazer", icon: "🎬", color: "#ec4899", type: "expense" } });
    expect(res.status).toBe(409);
  });

  it("aceita o código de convite em minúsculas e limita a dois membros", async () => {
    const ana = await newWallet("ana@teste.com");
    const bia = await newUser("bia@teste.com");
    expect((await call(joinCouple, { as: bia, body: { inviteCode: ana.inviteCode.toLowerCase() } })).status).toBe(200);
    expect((await call(getCouple, { as: bia })).data.members).toHaveLength(2);

    const caio = await newUser("caio@teste.com");
    expect((await call(joinCouple, { as: caio, body: { inviteCode: ana.inviteCode } })).status).toBe(409);
  });

  it("trocar de carteira descarta a vazia, mas nunca uma com lançamentos", async () => {
    const ana = await newWallet("ana@teste.com");
    const bia = await newWallet("bia@teste.com");
    const { data } = await call(createTx, { as: bia.token, body: tx(bia.categories[0].id) });

    expect((await call(joinCouple, { as: bia.token, body: { inviteCode: ana.inviteCode } })).status).toBe(409);
    expect((await call(listTx, { as: bia.token })).data.total).toBe(1);

    await call(deleteTx, { as: bia.token, id: data.id });
    expect((await call(joinCouple, { as: bia.token, body: { inviteCode: ana.inviteCode } })).status).toBe(200);
    expect(await prisma.couple.count()).toBe(1);
  });

  it("troca a senha e derruba as outras sessões", async () => {
    const first = await newUser("ana@teste.com");
    await call(login, { body: { email: "ana@teste.com", password: "segredo1" } });
    const second = jar.get("session_token")!;

    const wrong = await call(changePassword, { body: { currentPassword: "errada", newPassword: "segredo2" } });
    expect(wrong.status).toBe(400);
    const ok = await call(changePassword, { body: { currentPassword: "segredo1", newPassword: "segredo2" } });
    expect(ok.status).toBe(200);

    expect((await call(me, { as: first })).status).toBe(401);
    expect((await call(me, { as: second })).status).toBe(200);
    expect((await call(login, { body: { email: "ana@teste.com", password: "segredo2" } })).status).toBe(200);
  });

  it("recupera o acesso com um código de uso único", async () => {
    const old = await newUser("ana@teste.com");
    expect((await call(createRecovery, { body: { password: "errada" } })).status).toBe(400);
    const first = (await call(createRecovery, { body: { password: "segredo1" } })).data.code;
    const code = (await call(createRecovery, { body: { password: "segredo1" } })).data.code;
    expect((await call(me, { as: old })).data).toMatchObject({ hasRecoveryCode: true });
    expect(JSON.stringify((await call(me, { as: old })).data)).not.toContain("recoveryCodeHash");

    const reset = (c: string, email = "ana@teste.com") =>
      call(resetPassword, { body: { email, code: c, newPassword: "segredo2" } });
    expect((await reset(first)).status).toBe(400);
    expect((await reset(code, "outra@teste.com")).status).toBe(400);

    const statuses = (await Promise.all([reset(code), reset(code)])).map((r) => r.status).sort();
    expect(statuses).toEqual([200, 400]);
    expect((await call(me, { as: old })).status).toBe(401);
    expect((await call(login, { body: { email: "ana@teste.com", password: "segredo2" } })).status).toBe(200);
  });

  it("guarda só o hash do código e não revela se o e-mail existe", async () => {
    await newUser("ana@teste.com");
    const { code } = (await call(createRecovery, { body: { password: "segredo1" } })).data;
    const saved = await prisma.user.findUniqueOrThrow({ where: { email: "ana@teste.com" } });
    expect(saved.recoveryCodeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(saved)).not.toContain(code);

    const attempt = (email: string) => call(resetPassword, { body: { email, code: "ERRADO", newPassword: "segredo2" } });
    expect(await attempt("ana@teste.com")).toEqual(await attempt("ninguem@teste.com"));
  });

  it("bloqueia tentativas seguidas de recuperação", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      const body = { email: "ana@teste.com", code: "ERRADO", newPassword: "segredo2" };
      statuses.push((await call(resetPassword, { ip: "203.0.113.7", body })).status);
    }
    expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
  });

  it("não troca senha de quem não gerou código", async () => {
    await newUser("ana@teste.com");
    for (const code of ["", " ", "-", "null"]) {
      const res = await call(resetPassword, { body: { email: "ana@teste.com", code, newPassword: "invasor1" } });
      expect(res.status, JSON.stringify(code)).toBe(400);
    }
  });

  it("protege a conta demo, que é pública", async () => {
    const demo = await newUser("ana@demo.com");
    expect((await call(updateMe, { as: demo, body: { name: "Invasor" } })).status).toBe(403);
    expect((await call(changePassword, { body: { currentPassword: "segredo1", newPassword: "segredo2" } })).status).toBe(403);
    expect((await call(createRecovery, { body: { password: "segredo1" } })).status).toBe(403);
  });

  it("preenche os meses vazios da demo, sem duplicar nem tocar em outras carteiras", async () => {
    const other = await newWallet("bia@teste.com");
    const ana = await newWallet("ana@demo.com");
    const carlos = await newUser("carlos@demo.com");
    await call(joinCouple, { as: carlos, body: { inviteCode: ana.inviteCode } });
    const own = await call(createTx, { as: ana.token, body: tx(ana.categories[0].id, { description: "De um visitante" }) });

    const enter = () => call(login, { body: { email: "ana@demo.com", password: "segredo1" } });
    expect((await enter()).status).toBe(200);
    const { data } = await call(dashboard);
    expect(data.monthlyData.every((m: { income: number }) => m.income > 0)).toBe(true);
    expect(data.settlement.transfer).not.toBeNull();

    const total = await prisma.transaction.count();
    await Promise.all([enter(), enter()]);
    expect(await prisma.transaction.count()).toBe(total);
    expect(await prisma.transaction.count({ where: { id: own.data.id } })).toBe(1);
    expect(await prisma.transaction.count({ where: { date: { gt: new Date(todayISO()) } } })).toBe(0);
    expect((await call(listTx, { as: other.token })).data.total).toBe(0);

    // Virou o mês: só o que falta é criado.
    const month = getCurrentMonth();
    await prisma.transaction.deleteMany({ where: { date: { gte: new Date(`${month}-01`) } } });
    await enter();
    expect(await prisma.transaction.count()).toBe(total);
    expect((await call(listTx, { query: `month=${shiftMonth(month, -1)}&q=Aluguel` })).data.total).toBe(1);
  });

  it("renovar o convite invalida o código antigo", async () => {
    const ana = await newWallet("ana@teste.com");
    const { data } = await call(renewInvite, { as: ana.token, body: {} });
    const bia = await newUser("bia@teste.com");
    expect((await call(joinCouple, { as: bia, body: { inviteCode: ana.inviteCode } })).status).toBe(404);
    expect((await call(joinCouple, { as: bia, body: { inviteCode: data.inviteCode } })).status).toBe(200);
  });

  it("divide despesas e calcula o acerto", async () => {
    const ana = await newWallet("ana@teste.com");
    const bia = await newUser("bia@teste.com");
    await call(joinCouple, { as: bia, body: { inviteCode: ana.inviteCode } });
    const { data: couple } = await call(getCouple, { as: ana.token });
    const [anaId, biaId] = couple.members.map((m: { id: string }) => m.id);
    const id = ana.categories[0].id;

    await call(createTx, { as: ana.token, body: tx(id, { amount: 100, splitRatio: 0.5 }) });
    const other = await call(createTx, { as: ana.token, body: tx(id, { amount: 40, splitRatio: 0.5, paidBy: biaId }) });
    expect(other.data.userId).toBe(biaId);

    const { data } = await call(dashboard, { query: "month=2026-05" });
    expect(data.settlement).toMatchObject({ sharedTotal: 140, transfer: { from: { id: biaId }, to: { id: anaId }, amount: 30 } });

    // Receita não se divide, nem quando uma despesa dividida é convertida.
    expect((await call(patchTx, { id: other.data.id, body: { type: "income" } })).data.splitRatio).toBeNull();

    const stranger = await newWallet("caio@teste.com");
    const res = await call(createTx, { as: stranger.token, body: tx(stranger.categories[0].id, { paidBy: anaId }) });
    expect(res.status).toBe(400);
  });

  it("registra o acerto uma vez só, permite desfazer e isola por carteira", async () => {
    const ana = await newWallet("ana@teste.com");
    const bia = await newUser("bia@teste.com");
    await call(joinCouple, { as: bia, body: { inviteCode: ana.inviteCode } });
    await call(createTx, { as: ana.token, body: tx(ana.categories[0].id, { amount: 100, splitRatio: 0.5 }) });
    const current = async () => (await call(dashboard, { as: ana.token, query: "month=2026-05" })).data.settlement;

    const stale = await call(paySettlement, { as: bia, body: { month: "2026-05", amount: 40 } });
    expect(stale.status).toBe(409);

    const pay = () => call(paySettlement, { as: bia, body: { month: "2026-05", amount: 50 } });
    const statuses = (await Promise.all([pay(), pay()])).map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409]);
    const settled = await current();
    expect(settled).toMatchObject({ transfer: null, payments: [{ amount: 50 }] });

    const id = settled.payments[0].id;
    const stranger = await newWallet("caio@teste.com");
    expect((await call(undoPayment, { as: stranger.token, id })).status).toBe(404);
    expect((await call(undoPayment, { as: ana.token, id })).status).toBe(204);
    expect((await current()).transfer.amount).toBe(50);
  });

  it("limita tentativas mesmo quando chegam juntas", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => rateLimit("teste", 5, 60_000)));
    expect(results.filter((r) => r.allowed)).toHaveLength(5);
    expect((await rateLimit("outra", 5, 60_000)).allowed).toBe(true);

    await rateLimit("curta", 1, 1);
    await new Promise((r) => setTimeout(r, 10));
    expect((await rateLimit("curta", 1, 60_000)).allowed).toBe(true);
  });

  it("lança recorrentes uma vez só", async () => {
    const { token, categories } = await newWallet("ana@teste.com");
    await call(createTx, { as: token, body: tx(categories[0].id, { isRecurring: true, description: "Aluguel" }) });

    const { data: pending } = await call(listRecurring, { query: "month=2026-06" });
    expect(pending).toMatchObject([{ description: "Aluguel", date: "2026-06-30" }]);

    const body = { month: "2026-06", ids: [pending[0].id] };
    expect((await call(launchRecurring, { body })).data.created).toBe(1);
    expect((await call(launchRecurring, { body })).data.created).toBe(0);
    expect((await call(listTx, { query: "month=2026-06" })).data.total).toBe(1);
  });

  it("controla orçamentos por carteira e copia do mês anterior", async () => {
    const { token, categories } = await newWallet("ana@teste.com");
    const categoryId = categories[0].id;
    await call(createTx, { as: token, body: tx(categoryId) });
    await call(saveBudget, { as: token, body: { categoryId, month: "2026-05", limitAmount: 80 } });
    const saved = await call(saveBudget, { as: token, body: { categoryId, month: "2026-05", limitAmount: 90 } });

    const { data } = await call(listBudgets, { query: "month=2026-05" });
    expect(data).toMatchObject({ budgets: [{ limitAmount: 90 }], spent: { [categoryId]: 100 } });

    expect((await call(copyBudgets, { body: { month: "2026-06" } })).data.created).toBe(1);
    expect((await call(copyBudgets, { body: { month: "2026-06" } })).data.created).toBe(0);
    expect((await call(copyBudgets, { body: { month: "2026-09" } })).status).toBe(404);

    const other = await newWallet("bia@teste.com");
    expect((await call(deleteBudget, { as: other.token, id: saved.data.id })).status).toBe(404);
    expect((await call(deleteBudget, { as: token, id: saved.data.id })).status).toBe(204);
  });

  it("resume o mês no dashboard", async () => {
    const { token, categories } = await newWallet("ana@teste.com");
    const id = categories[0].id;
    await call(createTx, { as: token, body: tx(id, { amount: 10 }) });
    await call(createTx, { as: token, body: tx(id, { amount: 20 }) });
    await call(createTx, { as: token, body: tx(id, { type: "income", amount: 100_000 }) });
    await call(createTx, { as: token, body: tx(id, { amount: 10, date: "2026-04-01" }) });

    const { data } = await call(dashboard, { query: "month=2026-05" });
    expect(data).toMatchObject({ totalIncome: 100_000, totalExpense: 30, balance: 99_970 });
    expect(data.monthlyData).toHaveLength(6);
    expect(data.insights).toMatchObject({ expenseDiff: 200, incomeDiff: null, prevMonthExpense: 10 });
    expect(data.byCategory[0]).toMatchObject({ total: 30, isOverspending: true });
  });
});
