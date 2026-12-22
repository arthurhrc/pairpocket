import type { Prisma } from "@prisma/client";
import { generateInviteCode } from "./codes";

/** Domínio reservado: nunca recebe e-mail nem pode ser registrado. */
const REMOVED_DOMAIN = "@removido.invalid";

/**
 * Exclui a conta. Se a carteira continua com outra pessoa, os lançamentos ficam para ela e
 * quem saiu vira um registro anônimo. Se não sobra ninguém, tudo é apagado.
 */
export async function deleteAccount(tx: Prisma.TransactionClient, user: { id: string; coupleId: string | null }) {
  const { id, coupleId } = user;
  const othersInWallet = coupleId ? await tx.user.count({ where: { coupleId, NOT: { id } } }) : 0;

  if (coupleId && othersInWallet > 0) {
    await tx.session.deleteMany({ where: { userId: id } });
    await tx.passwordResetToken.deleteMany({ where: { userId: id } });
    await tx.user.update({
      where: { id },
      data: {
        name: "Ex-membro",
        email: `${id}${REMOVED_DOMAIN}`,
        password: "",
        recoveryCodeHash: null,
        avatarUrl: null,
        coupleId: null,
      },
    });
    // A vaga reabriu e quem saiu conhece o código antigo.
    await tx.couple.update({ where: { id: coupleId }, data: { inviteCode: generateInviteCode() } });
    return;
  }

  if (coupleId) {
    const authors = await tx.transaction.findMany({ where: { coupleId }, select: { userId: true }, distinct: ["userId"] });
    await tx.transaction.deleteMany({ where: { coupleId } });
    await tx.budget.deleteMany({ where: { coupleId } });
    await tx.couple.delete({ where: { id: coupleId } });
    // Registros anônimos de quem saiu antes só existiam por causa destes lançamentos.
    await tx.user.deleteMany({
      where: { id: { in: authors.map((a) => a.userId) }, coupleId: null, email: { endsWith: REMOVED_DOMAIN } },
    });
  }
  await tx.user.delete({ where: { id } });
}
