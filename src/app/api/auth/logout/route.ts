import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { route } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const POST = route(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    cookieStore.delete(SESSION_COOKIE);
    await prisma.session.deleteMany({ where: { token } });
  }
  return NextResponse.json({ ok: true });
});
