import { NextResponse } from "next/server";
import { ApiError, authedRoute, coupleRoute } from "@/lib/api";
import { DEFAULT_CATEGORIES } from "@/lib/categories";
import { generateInviteCode } from "@/lib/invite";
import { prisma } from "@/lib/prisma";

export const POST = authedRoute(async (_req, { user }) => {
  if (user.coupleId) throw new ApiError(409, "Você já tem uma carteira");

  const couple = await prisma.couple.create({
    data: {
      inviteCode: generateInviteCode(),
      members: { connect: { id: user.id } },
      categories: { create: DEFAULT_CATEGORIES.map((c) => ({ ...c, isDefault: true })) },
    },
  });
  return NextResponse.json({ id: couple.id, inviteCode: couple.inviteCode }, { status: 201 });
});

export const GET = coupleRoute(async (_req, { coupleId }) => {
  const couple = await prisma.couple.findUnique({
    where: { id: coupleId },
    include: {
      members: { select: { id: true, name: true, email: true, avatarUrl: true }, orderBy: { createdAt: "asc" } },
    },
  });
  return NextResponse.json(couple);
});
