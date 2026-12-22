import { describe, expect, it } from "vitest";
import { categoryAverages, monthlySeries, percentDiff, savingsForecast, type FinanceTx } from "@/lib/finance";

const tx = (date: string, amount: number, type = "expense", categoryId = "c1"): FinanceTx => ({
  date, amount, type, categoryId, userId: "u1",
});

describe("finanças", () => {
  it("não compara com mês anterior zerado ou negativo", () => {
    expect(percentDiff(150, 100)).toBe(50);
    expect(percentDiff(100, 0)).toBeNull();
    expect(percentDiff(100, -50)).toBeNull();
  });

  it("tira a média só dos meses com lançamentos", () => {
    expect(categoryAverages([tx("2026-04-10", 300)], "2026-05")).toEqual({ c1: 300 });
    expect(categoryAverages([tx("2026-04-10", 300), tx("2026-03-10", 100)], "2026-05")).toEqual({ c1: 200 });
    expect(categoryAverages([tx("2026-05-10", 300)], "2026-05")).toEqual({});
  });

  it("monta a série de seis meses", () => {
    const series = monthlySeries([tx("2026-01-31", 10), tx("2025-12-01", 5, "income")], "2026-02");
    expect(series.map((m) => m.month)).toEqual(["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]);
    expect(series[3].income).toBe(5);
    expect(series[4].expense).toBe(10);
  });

  it("inclui meses no vermelho na previsão de economia", () => {
    const history = [tx("2026-03-01", 100, "income"), tx("2026-04-01", 50)];
    expect(savingsForecast(history, "2026-05")).toEqual({ avgMonthlySaving: 25, trend: "down" });
    expect(savingsForecast([], "2026-05")).toEqual({ avgMonthlySaving: 0, trend: "neutral" });
  });
});
