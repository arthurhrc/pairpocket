import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Maior que o intervalo do monitor, para um atraso do agendador não deixar erro passar. */
const WINDOW_MS = 90 * 60_000;

/** Consultado pelo monitor. É público, então informa só quantos erros houve, nunca quais. */
export async function GET() {
  try {
    const recentErrors = await prisma.errorLog.count({ where: { lastSeenAt: { gte: new Date(Date.now() - WINDOW_MS) } } });
    return NextResponse.json({ database: true, recentErrors });
  } catch (e) {
    console.error("[health]", e);
    return NextResponse.json({ database: false }, { status: 503 });
  }
}
