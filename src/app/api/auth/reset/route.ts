import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ApiError, enforceRateLimit, parseBody, route } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { hashRecoveryCode } from "@/lib/codes";
import { prisma } from "@/lib/prisma";
import { emailSchema, passwordSchema } from "@/lib/schemas";

const schema = z.union([
  z.object({ token: z.string().min(1).max(128), newPassword: passwordSchema }),
  z.object({ email: emailSchema, code: z.string().min(1).max(64), newPassword: passwordSchema }),
]);

/** Consome o link recebido por e-mail e devolve de quem ele era. */
async function consumeToken(tx: Prisma.TransactionClient, token: string): Promise<string> {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const found = await tx.passwordResetToken.findUnique({ where: { tokenHash } });
  // Quem conseguir apagar o registro é quem usou o link: em requisições simultâneas, só uma passa.
  const { count } = await tx.passwordResetToken.deleteMany({ where: { tokenHash, expiresAt: { gt: new Date() } } });
  if (!found || count === 0) throw new ApiError(400, "Este link expirou ou já foi usado. Peça outro.");
  return found.userId;
}

/** Consome o código de recuperação e devolve de quem ele era. */
async function consumeCode(tx: Prisma.TransactionClient, email: string, code: string): Promise<string> {
  const { count } = await tx.user.updateMany({
    where: { email, recoveryCodeHash: hashRecoveryCode(code) },
    data: { recoveryCodeHash: null },
  });
  if (count === 0) throw new ApiError(400, "E-mail ou código de recuperação incorretos");
  return (await tx.user.findUniqueOrThrow({ where: { email }, select: { id: true } })).id;
}

/** Troca a senha com o link do e-mail ou com o código de recuperação, e desconecta todos os aparelhos. */
export const POST = route(async (req) => {
  await enforceRateLimit(req, "reset", 5);
  const input = await parseBody(req, schema);

  const password = await bcrypt.hash(input.newPassword, 12);
  const userId = await prisma.$transaction(async (tx) => {
    const id = "token" in input ? await consumeToken(tx, input.token) : await consumeCode(tx, input.email, input.code);
    await tx.user.update({ where: { id }, data: { password } });
    await tx.passwordResetToken.deleteMany({ where: { userId: id } });
    await tx.session.deleteMany({ where: { userId: id } });
    return id;
  });

  await startSession(userId);
  return NextResponse.json({ ok: true });
});
