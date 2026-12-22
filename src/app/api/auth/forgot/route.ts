import { after, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { ApiError, enforceRateLimit, parseBody, route } from "@/lib/api";
import { createSessionToken } from "@/lib/auth";
import { isDemo } from "@/lib/demo";
import { isEmailEnabled, sendEmail } from "@/lib/email";
import { recordError } from "@/lib/error-log";
import { prisma } from "@/lib/prisma";
import { emailSchema } from "@/lib/schemas";
import { siteUrl } from "@/lib/site";

const EXPIRES_MINUTES = 30;
const schema = z.object({ email: emailSchema });

/** Envia o link de nova senha. A resposta é sempre a mesma, para não revelar quem tem conta. */
export const POST = route(async (req) => {
  if (!isEmailEnabled()) throw new ApiError(404, "O envio de e-mail não está disponível. Use o código de recuperação.");
  const { email } = await parseBody(req, schema);
  await enforceRateLimit(req, "forgot", 3, email);

  // Depois da resposta: o tempo de envio também denunciaria que a conta existe.
  after(() => sendResetLink(email).catch((e) => recordError("server", "/api/auth/forgot", e)));
  return NextResponse.json({ ok: true });
});

async function sendResetLink(email: string) {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, email: true } });
  if (!user || isDemo(user)) return;

  const token = createSessionToken();
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: createHash("sha256").update(token).digest("hex"),
        expiresAt: new Date(Date.now() + EXPIRES_MINUTES * 60_000),
      },
    }),
  ]);

  await sendEmail({
    to: user.email,
    subject: "Nova senha no PairPocket",
    text: [
      `Oi, ${user.name.split(" ")[0]}!`,
      "",
      "Para criar uma nova senha, abra este link:",
      // O token vai depois do #, que o navegador não envia ao servidor nem a outros sites.
      `${siteUrl()}/reset#${token}`,
      "",
      `Ele vale por ${EXPIRES_MINUTES} minutos e só pode ser usado uma vez.`,
      "Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.",
    ].join("\n"),
  });
}
