import { NextResponse } from "next/server";
import { ApiError, coupleRoute, isPrismaError, parseBody } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/schemas";

export const GET = coupleRoute(async (_req, { coupleId }) => {
  const categories = await prisma.category.findMany({
    where: { coupleId },
    orderBy: { name: "asc" },
    include: { _count: { select: { transactions: true } } },
  });
  return NextResponse.json(categories.map(({ _count, ...c }) => ({ ...c, transactionCount: _count.transactions })));
});

export const POST = coupleRoute(async (req, { coupleId }) => {
  const data = await parseBody(req, categorySchema);
  const category = await prisma.category.create({ data: { ...data, coupleId } }).catch((e) => {
    if (isPrismaError(e, "P2002")) throw new ApiError(409, "Já existe uma categoria com esse nome");
    throw e;
  });
  return NextResponse.json(category, { status: 201 });
});
