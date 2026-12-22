import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { deleteAccount } from "@/lib/account";
import { ApiError, authedRoute, enforceRateLimit, isPrismaError, parseBody } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/auth";
import { toISODate, todayISO } from "@/lib/dates";
import { assertNotDemo } from "@/lib/demo";
import { prisma } from "@/lib/prisma";

const schema = z.object({ password: z.string().min(1).max(128) });

/** Cópia dos dados da pessoa e da carteira. Valores em centavos, como no banco. */
export const GET = authedRoute(async (_req, { user }) => {
  const { name, email, createdAt, coupleId } = user;
  const couple = coupleId
    ? await prisma.couple.findUnique({
        where: { id: coupleId },
        select: {
          createdAt: true,
          members: { select: { name: true } },
          categories: { select: { name: true, type: true, icon: true, color: true } },
          budgets: { select: { month: true, limitAmount: true, category: { select: { name: true } } } },
          goals: { select: { month: true, name: true, targetAmount: true, targetDate: true } },
          settlementPayments: {
            select: { month: true, amount: true, createdAt: true, from: { select: { name: true } }, to: { select: { name: true } } },
          },
          transactions: {
            orderBy: { date: "asc" },
            select: {
              date: true, type: true, amount: true, description: true, isRecurring: true, splitRatio: true,
              category: { select: { name: true } }, user: { select: { name: true } },
            },
          },
        },
      })
    : null;

  const body = {
    exportadoEm: new Date().toISOString(),
    observacao: "Valores em centavos",
    conta: { name, email, createdAt },
    carteira: couple && { ...couple, transactions: couple.transactions.map((t) => ({ ...t, date: toISODate(t.date) })) },
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="pairpocket-meus-dados-${todayISO()}.json"`,
      "Cache-Control": "no-store",
    },
  });
});

export const DELETE = authedRoute(async (req, { user }) => {
  assertNotDemo(user);
  await enforceRateLimit(req, "password", 5, user.id);
  const { password } = await parseBody(req, schema);
  if (!(await bcrypt.compare(password, user.password))) throw new ApiError(400, "Senha incorreta");

  // Serializável: se os dois saírem ao mesmo tempo, um deles precisa ver que ficou por último.
  await prisma
    .$transaction((tx) => deleteAccount(tx, user), { isolationLevel: "Serializable" })
    .catch((e) => {
      if (isPrismaError(e, "P2034")) throw new ApiError(409, "Não foi possível excluir agora. Tente novamente.");
      throw e;
    });

  (await cookies()).delete(SESSION_COOKIE);
  return new NextResponse(null, { status: 204 });
});
