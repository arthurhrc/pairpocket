import { createHash } from "node:crypto";
import { prisma } from "./prisma";

const RETENTION_DAYS = 30;
const MAX_MESSAGE = 200;

/** Mensagens do Prisma trazem os dados da consulta. Delas, só o tipo e o código são guardados. */
function describe(error: unknown): string {
  if (!(error instanceof Error)) return "Erro desconhecido";
  if (error.name.startsWith("PrismaClient")) {
    return "code" in error ? `${error.name} ${error.code}` : error.name;
  }
  return `${error.name}: ${error.message}`.replace(/\S+@\S+/g, "<e-mail>").slice(0, MAX_MESSAGE);
}

/** Troca ids por um marcador, para o mesmo erro em registros diferentes contar como um só. */
function normalizePath(path: string): string {
  return path.split(/[?#]/)[0].replace(/\/[a-z0-9]{20,}(?=\/|$)/gi, "/:id").slice(0, MAX_MESSAGE);
}

/** Registra um erro inesperado para o monitor avisar. Nunca lança: falhar aqui não pode piorar a falha original. */
export async function recordError(source: "server" | "client", path: string, error: unknown): Promise<void> {
  try {
    const entry = { source, path: normalizePath(path), message: describe(error) };
    const fingerprint = createHash("sha256").update(Object.values(entry).join("\n")).digest("hex");
    const now = new Date();
    await prisma.errorLog.upsert({
      where: { fingerprint },
      create: { fingerprint, ...entry },
      update: { count: { increment: 1 }, lastSeenAt: now },
    });
    await prisma.errorLog.deleteMany({
      where: { lastSeenAt: { lt: new Date(now.getTime() - RETENTION_DAYS * 86_400_000) } },
    });
  } catch (e) {
    console.error("[error-log] não foi possível registrar o erro", e);
  }
}
