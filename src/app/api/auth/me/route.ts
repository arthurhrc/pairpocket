import { NextResponse } from "next/server";
import { z } from "zod";
import { authedRoute, parseBody } from "@/lib/api";
import { assertNotDemo } from "@/lib/demo";
import { isEmailEnabled } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { nameSchema } from "@/lib/schemas";

export const GET = authedRoute(async (_req, { user }) => {
  const { id, name, email, avatarUrl, coupleId, recoveryCodeHash } = user;
  return NextResponse.json({ id, name, email, avatarUrl, coupleId, hasRecoveryCode: recoveryCodeHash !== null, emailRecovery: isEmailEnabled() });
});

export const PATCH = authedRoute(async (req, { user }) => {
  assertNotDemo(user);
  const { name } = await parseBody(req, z.object({ name: nameSchema }));
  await prisma.user.update({ where: { id: user.id }, data: { name } });
  return NextResponse.json({ name });
});
