import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/** Nos previews, DATABASE_URL aponta para produção. Sem um banco próprio, é melhor falhar do que usá-lo. */
function databaseUrl(): string | undefined {
  if (process.env.VERCEL_ENV !== "preview") return process.env.DATABASE_URL;
  if (!process.env.PREVIEW_DATABASE_URL) throw new Error("PREVIEW_DATABASE_URL não está definida");
  return process.env.PREVIEW_DATABASE_URL;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl(),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
