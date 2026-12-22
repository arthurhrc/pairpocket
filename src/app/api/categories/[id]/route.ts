import { NextResponse } from "next/server";
import { ApiError, coupleRoute, isPrismaError, parseBody } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/schemas";

type Params = { id: string };

export const PATCH = coupleRoute<Params>(async (req, { coupleId, params: { id } }) => {
  const data = await parseBody(req, categorySchema.partial());
  const updated = await prisma.category.update({ where: { id, coupleId }, data }).catch((e) => {
    if (isPrismaError(e, "P2025")) throw new ApiError(404, "Categoria não encontrada");
    if (isPrismaError(e, "P2002")) throw new ApiError(409, "Já existe uma categoria com esse nome");
    throw e;
  });
  return NextResponse.json(updated);
});

/** Com lançamentos na categoria, exige `?moveTo=<id>` indicando para onde eles vão. */
export const DELETE = coupleRoute<Params>(async (req, { coupleId, params: { id } }) => {
  const moveTo = req.nextUrl.searchParams.get("moveTo");

  await prisma.$transaction(async (tx) => {
    const category = await tx.category.findFirst({ where: { id, coupleId } });
    if (!category) throw new ApiError(404, "Categoria não encontrada");

    if (moveTo) {
      const target = await tx.category.findFirst({ where: { id: moveTo, coupleId, NOT: { id } } });
      if (!target) throw new ApiError(400, "Categoria de destino inválida");
      await tx.transaction.updateMany({ where: { categoryId: id, coupleId }, data: { categoryId: moveTo } });
    } else if ((await tx.transaction.count({ where: { categoryId: id } })) > 0) {
      throw new ApiError(409, "Esta categoria tem lançamentos. Escolha para onde movê-los.");
    }

    await tx.budget.deleteMany({ where: { categoryId: id, coupleId } });
    await tx.category.delete({ where: { id, coupleId } });
  });
  return new NextResponse(null, { status: 204 });
});
