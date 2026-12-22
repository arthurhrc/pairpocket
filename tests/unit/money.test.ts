import { describe, expect, it } from "vitest";
import { amountToInput, formatCurrency, parseAmount, sumCents } from "@/lib/money";

describe("dinheiro", () => {
  it.each([
    ["1.234,56", 1234.56],
    ["1234,5", 1234.5],
    ["1234.56", 1234.56],
    ["1.234", 1234],
    ["1.234.567", 1234567],
    ["R$ 10", 10],
  ])("lê %s", (input, expected) => expect(parseAmount(input)).toBe(expected));

  it.each(["", "abc", "-5", "1,2,3", "1.2.3"])("recusa %j", (input) => expect(parseAmount(input)).toBeNaN());

  it("soma sem erro de ponto flutuante", () => {
    expect(sumCents([0.1, 0.2])).toBe(0.3);
  });

  it("formata em reais", () => {
    expect(formatCurrency(1234.5)).toBe("R$\u00a01.234,50");
    expect(parseAmount(amountToInput(1234.5))).toBe(1234.5);
  });
});
