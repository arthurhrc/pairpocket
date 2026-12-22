import { ApiError } from "./api";
import { refreshDemo } from "./demo-data";
import { prisma } from "./prisma";

const ANA = "ana@demo.com";
const CARLOS = "carlos@demo.com";

export function isDemo(user: { email: string }) {
  return user.email === ANA || user.email === CARLOS;
}

/** A conta demo é pública: sem isto, qualquer visitante trocaria a senha e trancaria os outros para fora. */
export function assertNotDemo(user: { email: string }) {
  if (isDemo(user)) throw new ApiError(403, "A conta de demonstração não pode ser alterada");
}

/** Chamado no login. Uma falha aqui só deixa a demo desatualizada, nunca impede a entrada. */
export async function prepareDemo(user: { email: string; coupleId: string | null }) {
  if (!isDemo(user) || !user.coupleId) return;
  try {
    const members = await prisma.user.findMany({
      where: { coupleId: user.coupleId, email: { in: [ANA, CARLOS] } },
      select: { id: true, email: true },
    });
    const ana = members.find((m) => m.email === ANA);
    const carlos = members.find((m) => m.email === CARLOS);
    if (ana && carlos) await refreshDemo(prisma, user.coupleId, { ana: ana.id, carlos: carlos.id });
  } catch (e) {
    console.error("[demo] não foi possível atualizar os dados", e);
  }
}
