import { NextResponse } from "next/server";
import { ApiError, coupleRoute } from "@/lib/api";
import { prisma } from "@/lib/prisma";

/** Desfaz um pagamento marcado por engano. */
export const DELETE = coupleRoute<{ id: string }>(async (_req, { coupleId, params: { id } }) => {
  const { count } = await prisma.settlementPayment.deleteMany({ where: { id, coupleId } });
  if (count === 0) throw new ApiError(404, "Pagamento não encontrado");
  return new NextResponse(null, { status: 204 });
});
