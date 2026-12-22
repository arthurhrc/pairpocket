import type { Prisma } from "@prisma/client";

export const transactionInclude = {
  user: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, icon: true, color: true } },
} satisfies Prisma.TransactionInclude;
