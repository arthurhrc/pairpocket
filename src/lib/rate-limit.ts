import { createHash } from "node:crypto";
import { prisma } from "./prisma";

const CLEANUP_CHANCE = 0.01;

/**
 * Conta tentativas no banco, e não em memória: na Vercel cada instância teria a própria
 * contagem. O upsert é atômico, então requisições simultâneas não escapam do limite.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<{ allowed: boolean; retryAfter: number }> {
  const now = Date.now();
  // A chave traz o IP da pessoa, que não precisa ficar legível no banco.
  const hashed = createHash("sha256").update(key).digest("hex");

  const [entry] = await prisma.$queryRaw<{ count: number; resetAt: bigint }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${hashed}, 1, ${now + windowMs})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN ${now + windowMs} ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;

  if (Math.random() < CLEANUP_CHANCE) {
    await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => {});
  }
  return { allowed: entry.count <= limit, retryAfter: Math.max(1, Math.ceil((Number(entry.resetAt) - now) / 1000)) };
}

export function getRateLimitKey(req: Request, prefix: string): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "unknown";
  return `${prefix}:${ip}`;
}
