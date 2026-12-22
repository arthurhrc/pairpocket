import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { ApiError, coupleRoute, monthParam, parseBody } from "@/lib/api";
import { monthRange } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/schemas";
import { assertMember, transactionInclude } from "@/lib/transactions";

const PAGE_SIZE = 50;

export const GET = coupleRoute(async (req, { coupleId }) => {
  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type");
  const categoryId = searchParams.get("categoryId");
  const search = searchParams.get("q")?.trim().slice(0, 100);
  const page = /^\d{1,5}$/.test(searchParams.get("page") ?? "") ? Number(searchParams.get("page")) : 0;

  const where: Prisma.TransactionWhereInput = {
    coupleId,
    ...(searchParams.get("month") && { date: monthRange(monthParam(req)) }),
    ...((type === "income" || type === "expense") && { type }),
    ...(categoryId && { categoryId }),
    ...(search && { description: { contains: search, mode: "insensitive" } }),
  };

  const [data, total] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      include: transactionInclude,
      // O id desempata lançamentos iguais: sem ordem total, a paginação repete ou pula itens.
      orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      take: PAGE_SIZE,
      skip: page * PAGE_SIZE,
    }),
    prisma.transaction.count({ where }),
  ]);

  return NextResponse.json({ data, total, page, pageSize: PAGE_SIZE, hasMore: (page + 1) * PAGE_SIZE < total });
});

export const POST = coupleRoute(async (req, { user, coupleId }) => {
  const { date, paidBy = user.id, splitRatio, ...data } = await parseBody(req, transactionSchema);

  const category = await prisma.category.findFirst({ where: { id: data.categoryId, coupleId } });
  if (!category) throw new ApiError(400, "Categoria inválida");

  if (paidBy !== user.id) await assertMember(coupleId, paidBy);

  const transaction = await prisma.transaction.create({
    data: {
      ...data,
      date: new Date(date),
      splitRatio: data.type === "expense" ? splitRatio : null,
      coupleId,
      userId: paidBy,
    },
    include: transactionInclude,
  });
  return NextResponse.json(transaction, { status: 201 });
});
