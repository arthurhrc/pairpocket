import { describe, expect, it } from "vitest";
import {
  daysInMonth, formatDate, getCurrentMonth, getMonthLabel, isValidISODate, monthRange, monthsUntil, shiftMonth, todayISO,
} from "@/lib/dates";

describe("datas", () => {
  it("usa o dia do Brasil mesmo quando em UTC já virou", () => {
    const night = new Date("2026-06-01T01:30:00Z");
    expect(todayISO(night)).toBe("2026-05-31");
    expect(getCurrentMonth(night)).toBe("2026-05");
  });

  it("exibe o dia gravado, sem recuar por causa do fuso", () => {
    expect(formatDate("2026-05-01T00:00:00.000Z")).toBe("01/05/2026");
    expect(getMonthLabel("2026-01")).toBe("janeiro de 2026");
  });

  it("soma meses atravessando o ano", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-11", 3)).toBe("2027-02");
    expect(monthsUntil("2026-11", "2027-02")).toBe(3);
  });

  it("calcula limites do mês", () => {
    expect(monthRange("2026-12").lt.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(daysInMonth("2028-02")).toBe(29);
  });

  it("rejeita datas que não existem", () => {
    expect(isValidISODate("2026-02-28")).toBe(true);
    expect(isValidISODate("2026-02-31")).toBe(false);
    expect(isValidISODate("28/02/2026")).toBe(false);
  });
});
