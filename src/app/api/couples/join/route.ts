import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, authedRoute, enforceRateLimit, isPrismaError, parseBody } from "@/lib/api";
import { inviteCodeVariants } from "@/lib/invite";
import { prisma } from "@/lib/prisma";

const schema = z.object({ inviteCode: z.string().trim().min(1).max(64) });

export const POST = authedRoute(async (req, { user }) => {
  await enforceRateLimit(req, "couple_join", 10);
  const { inviteCode } = await parseBody(req, schema);

  const join = prisma.$transaction(
    async (tx) => {
      const couple = await tx.couple.findFirst({
        where: { inviteCode: { in: inviteCodeVariants(inviteCode) } },
        include: { members: { select: { id: true } } },
      });
      if (!couple) throw new ApiError(404, "Código inválido");
      if (couple.members.some((m) => m.id === user.id)) throw new ApiError(409, "Você já faz parte desta carteira");
      if (couple.members.length >= 2) throw new ApiError(409, "Esta carteira já está completa");

      const me = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      await tx.user.update({ where: { id: user.id }, data: { coupleId: couple.id } });

      // É comum os dois criarem uma carteira antes de se vincularem. Se a antiga
      // está vazia, é descartada; se tem lançamentos, trocar perderia dados.
      if (me.coupleId) {
        const [members, transactions] = await Promise.all([
          tx.user.count({ where: { coupleId: me.coupleId } }),
          tx.transaction.count({ where: { coupleId: me.coupleId } }),
        ]);
        if (members > 0 || transactions > 0) {
          throw new ApiError(409, "Sua carteira atual já está em uso. Não é possível trocar sem perder os lançamentos.");
        }
        await tx.budget.deleteMany({ where: { coupleId: me.coupleId } });
        await tx.couple.delete({ where: { id: me.coupleId } });
      }
    },
    // Impede que duas pessoas ocupem a mesma vaga ao mesmo tempo.
    { isolationLevel: "Serializable" }
  );

  await join.catch((e) => {
    if (isPrismaError(e, "P2034")) throw new ApiError(409, "Não foi possível entrar agora. Tente novamente.");
    throw e;
  });
  return NextResponse.json({ ok: true });
});
