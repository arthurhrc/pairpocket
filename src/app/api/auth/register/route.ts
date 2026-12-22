import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ApiError, enforceRateLimit, isPrismaError, parseBody, route } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emailSchema, nameSchema, passwordSchema } from "@/lib/schemas";

const schema = z.object({ name: nameSchema, email: emailSchema, password: passwordSchema });

export const POST = route(async (req) => {
  await enforceRateLimit(req, "register", 5);
  const { name, email, password } = await parseBody(req, schema);

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { name, email, password: hashed } }).catch((e) => {
    if (isPrismaError(e, "P2002")) throw new ApiError(409, "E-mail já cadastrado");
    throw e;
  });

  await startSession(user.id);
  return NextResponse.json({ id: user.id, name: user.name, email: user.email }, { status: 201 });
});
