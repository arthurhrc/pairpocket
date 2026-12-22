import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { transactionsToCSV } from "@/lib/export";
import { generateInviteCode, generateRecoveryCode, hashRecoveryCode, inviteCodeVariants } from "@/lib/codes";
import { getInitials } from "@/lib/utils";
import { proxy } from "@/proxy";
import type { TransactionWithRelations } from "@/types";

describe("convite", () => {
  it("gera códigos sem caracteres ambíguos", () => {
    for (let i = 0; i < 200; i++) expect(generateInviteCode()).toMatch(/^[2-9A-HJKMNP-Z]{8}$/);
  });

  it("procura o código em maiúsculas e minúsculas", () => {
    expect(inviteCodeVariants(" aB2 ")).toEqual(["aB2", "ab2", "AB2"]);
  });
});

describe("código de recuperação", () => {
  it("aceita o código sem hífens, com espaços e em minúsculas", () => {
    const code = generateRecoveryCode();
    expect(code).toMatch(/^([2-9A-HJKMNP-Z]{5}-){3}[2-9A-HJKMNP-Z]{5}$/);
    expect(hashRecoveryCode(` ${code.toLowerCase().replaceAll("-", " ")} `)).toBe(hashRecoveryCode(code));
    expect(hashRecoveryCode(generateRecoveryCode())).not.toBe(hashRecoveryCode(code));
  });
});

describe("CSV", () => {
  const tx = {
    type: "expense", amount: 123450, description: '=HYPERLINK("x");y', date: "2026-05-01T00:00:00.000Z",
    category: { name: "Lazer" }, user: { name: "Ana" },
  } as TransactionWithRelations;

  it("escapa separadores e neutraliza fórmulas", () => {
    expect(transactionsToCSV([tx]).split("\r\n")[1]).toBe(`01/05/2026;Despesa;Lazer;"'=HYPERLINK(""x"");y";-1234,50;Ana`);
  });
});

describe("proxy", () => {
  const request = (path: string, headers: Record<string, string> = {}, method = "POST") =>
    proxy(new NextRequest(`https://pairpocket.vercel.app${path}`, { method, headers: { host: "pairpocket.vercel.app", ...headers } }));

  it("bloqueia origens que só contêm o domínio", () => {
    expect(request("/api/goals", { origin: "https://pairpocket.vercel.app.golpe.com" }).status).toBe(403);
    expect(request("/api/auth/login", { origin: "https://golpe.com" }).status).toBe(403);
    expect(request("/api/goals", { origin: "https://pairpocket.vercel.app" }).status).toBe(200);
  });

  it("manda para o login quem não tem sessão", () => {
    expect(request("/dashboard", {}, "GET").headers.get("location")).toContain("/login");
    expect(request("/dashboard", { cookie: "session_token=x" }, "GET").status).toBe(200);
  });
});

it("gera iniciais mesmo com espaços sobrando", () => {
  expect(getInitials("  Ana  Silva Souza")).toBe("AS");
});
