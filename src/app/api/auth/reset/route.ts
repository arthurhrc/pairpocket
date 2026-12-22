import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ApiError, enforceRateLimit, parseBody, route } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { hashRecoveryCode } from "@/lib/codes";
import { prisma } from "@/lib/prisma";
import { emailSchema, passwordSchema } from "@/lib/schemas";

const schema = z.object({ email: emailSchema, code: z.string().min(1).max(64), newPassword: passwordSchema });

/** Troca a senha com o código de recuperação, que só serve uma vez, e desconecta todos os aparelhos. */
export const POST = route(async (req) => {
  await enforceRateLimit(req, "reset", 5);
  const { email, code, newPassword } = await parseBody(req, schema);

  const password = await bcrypt.hash(newPassword, 12);
  const userId = await prisma.$transaction(async (tx) => {
    // O hash na condição do update impede que o mesmo código seja usado duas vezes ao mesmo tempo.
    const { count } = await tx.user.updateMany({
      where: { email, recoveryCodeHash: hashRecoveryCode(code) },
      data: { password, recoveryCodeHash: null },
    });
    if (count === 0) throw new ApiError(400, "E-mail ou código de recuperação incorretos");
    const { id } = await tx.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
    await tx.session.deleteMany({ where: { userId: id } });
    return id;
  });

  await startSession(userId);
  return NextResponse.json({ ok: true });
});
