import { NextResponse } from "next/server";
import { ApiError, coupleRoute } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export const DELETE = coupleRoute<{ id: string }>(async (_req, { coupleId, params: { id } }) => {
  const { count } = await prisma.budget.deleteMany({ where: { id, coupleId } });
  if (count === 0) throw new ApiError(404, "Orçamento não encontrado");
  return new NextResponse(null, { status: 204 });
});
