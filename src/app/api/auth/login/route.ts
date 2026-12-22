import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ApiError, enforceRateLimit, parseBody, route } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { prepareDemo } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { emailSchema } from "@/lib/schemas";

const schema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });

// Comparado quando o e-mail não existe, para o tempo de resposta não revelar quem tem conta.
const DUMMY_HASH = bcrypt.hashSync("pairpocket", 12);

export const POST = route(async (req) => {
  await enforceRateLimit(req, "login", 5);
  const { email, password } = await parseBody(req, schema);

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !valid) throw new ApiError(401, "E-mail ou senha incorretos");

  await prepareDemo(user);
  await startSession(user.id);
  return NextResponse.json({ id: user.id, name: user.name, email: user.email, coupleId: user.coupleId });
});
