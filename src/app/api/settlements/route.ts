import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, coupleRoute, isPrismaError, parseBody } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { amountSchema, monthSchema } from "@/lib/schemas";
import { loadSettlement } from "@/lib/settlement-data";

const CHANGED = "O valor do acerto mudou. Confira o novo valor e tente de novo.";

const schema = z.object({
  month: monthSchema,
  /** Valor que a pessoa viu na tela, em centavos. Se não for mais o devido, nada é registrado. */
  amount: amountSchema,
});

/** Registra que o acerto em aberto do mês foi pago. */
export const POST = coupleRoute(async (req, { coupleId }) => {
  const { month, amount } = await parseBody(req, schema);

  // Serializável: clique duplo, ou os dois marcando juntos, não registra o pagamento em dobro.
  const pay = prisma.$transaction(
    async (tx) => {
      const transfer = (await loadSettlement(tx, coupleId, month))?.transfer;
      if (!transfer || transfer.amount !== amount) throw new ApiError(409, CHANGED);
      return tx.settlementPayment.create({
        data: { coupleId, month, amount, fromUserId: transfer.from.id, toUserId: transfer.to.id },
      });
    },
    { isolationLevel: "Serializable" }
  );

  const payment = await pay.catch((e) => {
    if (isPrismaError(e, "P2034")) throw new ApiError(409, CHANGED);
    throw e;
  });
  return NextResponse.json(payment, { status: 201 });
});
