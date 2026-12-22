import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ApiError, authedRoute, enforceRateLimit, parseBody } from "@/lib/api";
import { assertNotDemo } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { passwordSchema } from "@/lib/schemas";

const schema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: passwordSchema });

export const POST = authedRoute(async (req, { user, sessionId }) => {
  assertNotDemo(user);
  await enforceRateLimit(req, "password", 5, user.id);
  const { currentPassword, newPassword } = await parseBody(req, schema);

  if (!(await bcrypt.compare(currentPassword, user.password))) throw new ApiError(400, "Senha atual incorreta");

  const password = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { password } }),
    prisma.session.deleteMany({ where: { userId: user.id, NOT: { id: sessionId } } }),
  ]);
  return NextResponse.json({ ok: true });
});
