import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ApiError, authedRoute, enforceRateLimit, parseBody } from "@/lib/api";
import { generateRecoveryCode, hashRecoveryCode } from "@/lib/codes";
import { assertNotDemo } from "@/lib/demo";
import { prisma } from "@/lib/prisma";

const schema = z.object({ password: z.string().min(1).max(128) });

/**
 * Gera um código de recuperação e invalida o anterior. É a única vez que ele aparece.
 * Pede a senha para que um aparelho esquecido aberto não baste para tomar a conta.
 */
export const POST = authedRoute(async (req, { user }) => {
  assertNotDemo(user);
  await enforceRateLimit(req, "password", 5, user.id);
  const { password } = await parseBody(req, schema);
  if (!(await bcrypt.compare(password, user.password))) throw new ApiError(400, "Senha incorreta");

  const code = generateRecoveryCode();
  await prisma.user.update({ where: { id: user.id }, data: { recoveryCodeHash: hashRecoveryCode(code) } });
  return NextResponse.json({ code }, { status: 201 });
});
