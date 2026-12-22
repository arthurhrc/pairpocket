import type { Prisma } from "@prisma/client";
import { ApiError } from "./api";
import { prisma } from "./prisma";

export const transactionInclude = {
  user: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, icon: true, color: true } },
} satisfies Prisma.TransactionInclude;

/** Só membros da carteira podem aparecer como quem pagou ou recebeu. */
export async function assertMember(coupleId: string, userId: string) {
  const member = await prisma.user.findFirst({ where: { id: userId, coupleId }, select: { id: true } });
  if (!member) throw new ApiError(400, "Pessoa inválida");
}
