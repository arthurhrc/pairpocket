import { describe, expect, it } from "vitest";
import { amountToInput, formatCurrency, parseAmount } from "@/lib/money";

describe("dinheiro", () => {
  it.each([
    ["1.234,56", 123456],
    ["1234,5", 123450],
    ["1234.56", 123456],
    ["1.234", 123400],
    ["1.234.567", 123456700],
    ["R$ 10", 1000],
    ["0,29", 29],
    // Em ponto flutuante, 1.005 * 100 fica abaixo de 100,5 e arredondaria para 100
    ["1,005", 101],
  ])("lê %s", (input, expected) => expect(parseAmount(input)).toBe(expected));

  it.each(["", "abc", "-5", "1,2,3", "1.2.3"])("recusa %j", (input) => expect(parseAmount(input)).toBeNaN());

  it("todo valor de 0,00 a 999,99 volta igual depois de escrito e lido", () => {
    for (let cents = 0; cents < 100_000; cents++) expect(parseAmount(amountToInput(cents))).toBe(cents);
  });

  it("formata em reais", () => {
    expect(formatCurrency(123450)).toBe("R$\u00a01.234,50");
    expect(parseAmount(amountToInput(123450))).toBe(123450);
  });
});
