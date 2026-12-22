import { NextResponse } from "next/server";
import { coupleRoute } from "@/lib/api";
import { generateInviteCode } from "@/lib/invite";
import { prisma } from "@/lib/prisma";

/** Troca o código de convite, invalidando o anterior. */
export const POST = coupleRoute(async (_req, { coupleId }) => {
  const { inviteCode } = await prisma.couple.update({
    where: { id: coupleId },
    data: { inviteCode: generateInviteCode() },
  });
  return NextResponse.json({ inviteCode });
});
