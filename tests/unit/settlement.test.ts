import { describe, expect, it } from "vitest";
import { pendingRecurring, sameDayIn } from "@/lib/recurring";
import { incomeRatio, settle } from "@/lib/settlement";

const ana = { id: "a", name: "Ana" };
const caio = { id: "c", name: "Caio" };
const paid = (userId: string, amount: number, splitRatio: number | null, type = "expense") => ({ userId, amount, splitRatio, type });

describe("acerto de contas", () => {
  it("compensa o que cada um pagou", () => {
    const result = settle([paid("a", 100, 0.5), paid("c", 40, 0.5)], [ana, caio]);
    expect(result).toEqual({ sharedTotal: 140, transfer: { from: caio, to: ana, amount: 30 }, payments: [] });
  });

  it("usa a parte de quem pagou em divisões desiguais", () => {
    expect(settle([paid("c", 100, 0.3)], [ana, caio])?.transfer).toEqual({ from: ana, to: caio, amount: 70 });
  });

  it("ignora despesas não divididas e receitas", () => {
    expect(settle([paid("a", 100, null), paid("a", 50, 0.5, "income")], [ana, caio])).toEqual({ sharedTotal: 0, transfer: null, payments: [] });
  });

  it("não perde centavos em valores ímpares", () => {
    expect(settle([paid("a", 1, 0.5), paid("c", 1, 0.5)], [ana, caio])?.transfer).toBeNull();
    expect(settle([paid("a", 1001, 0.5)], [ana, caio])?.transfer?.amount).toBe(500);
  });

  it("abate pagamentos e mostra a diferença se as despesas mudarem", () => {
    const payment = { id: "p", fromUserId: "c", toUserId: "a", amount: 50, createdAt: new Date(0) };
    expect(settle([paid("a", 100, 0.5)], [ana, caio], [payment])?.transfer).toBeNull();
    expect(settle([paid("a", 160, 0.5)], [ana, caio], [payment])?.transfer).toEqual({ from: caio, to: ana, amount: 30 });
    expect(settle([paid("a", 60, 0.5)], [ana, caio], [payment])?.transfer).toEqual({ from: ana, to: caio, amount: 20 });
    expect(settle([], [ana, caio], [payment])?.transfer).toEqual({ from: ana, to: caio, amount: 50 });
  });

  it("não existe com uma pessoa só", () => expect(settle([], [ana])).toBeNull());

  it("calcula a proporção pela renda", () => {
    const partners = [{ userId: "a", income: 6000 }, { userId: "c", income: 4000 }];
    expect(incomeRatio(partners, "a")).toBe(0.6);
    expect(incomeRatio([{ userId: "a", income: 0 }], "a")).toBeNull();
  });
});

describe("recorrentes", () => {
  it("lista só o que falta, sem repetir", () => {
    const rent = { description: "Aluguel", type: "expense" };
    const net = { description: "Internet", type: "expense" };
    expect(pendingRecurring([rent, net, { ...net }], [{ description: " aluguel ", type: "expense" }])).toEqual([net]);
  });

  it("respeita o último dia do mês", () => {
    expect(sameDayIn("2026-02", "2026-01-31T00:00:00Z")).toBe("2026-02-28");
    expect(sameDayIn("2026-03", "2026-02-10T00:00:00Z")).toBe("2026-03-10");
  });
});
