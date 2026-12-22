import { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { getSession } from "./auth";
import { getCurrentMonth, MONTH_RE } from "./dates";
import { recordError } from "./error-log";
import { getRateLimitKey, rateLimit } from "./rate-limit";
import { PayloadTooLargeError, readBodyWithLimit } from "./sanitize";

/** Erro esperado: a mensagem é mostrada ao usuário. Qualquer outro erro vira um 500 genérico. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public headers?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RouteContext<P> = { params: Promise<P> };
type SessionUser = NonNullable<Awaited<ReturnType<typeof getSession>>>["user"];

export function route<P = Record<string, never>>(
  handler: (req: NextRequest, params: P) => Promise<Response>
) {
  return async (req: NextRequest, ctx: RouteContext<P>) => {
    try {
      return await handler(req, await ctx?.params);
    } catch (e) {
      if (e instanceof ApiError) {
        return NextResponse.json({ error: e.message }, { status: e.status, headers: e.headers });
      }
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, e);
      await recordError("server", `${req.method} ${req.nextUrl.pathname}`, e);
      return NextResponse.json({ error: "Erro interno. Tente novamente." }, { status: 500 });
    }
  };
}

export function authedRoute<P = Record<string, never>>(
  handler: (req: NextRequest, ctx: { user: SessionUser; sessionId: string; params: P }) => Promise<Response>
) {
  return route<P>(async (req, params) => {
    const session = await getSession();
    if (!session) throw new ApiError(401, "Não autenticado");
    return handler(req, { user: session.user, sessionId: session.id, params });
  });
}

/** Rota que só faz sentido para quem já tem carteira. Tudo que ela toca deve ser filtrado por `coupleId`. */
export function coupleRoute<P = Record<string, never>>(
  handler: (req: NextRequest, ctx: { user: SessionUser; coupleId: string; params: P }) => Promise<Response>
) {
  return authedRoute<P>(async (req, { user, params }) => {
    if (!user.coupleId) throw new ApiError(404, "Você ainda não tem uma carteira");
    return handler(req, { user, coupleId: user.coupleId, params });
  });
}

export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.output<S>> {
  let body: unknown;
  try {
    body = await readBodyWithLimit(req);
  } catch (e) {
    if (e instanceof PayloadTooLargeError) throw new ApiError(413, "Requisição muito grande");
    throw new ApiError(400, "Dados inválidos");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "Dados inválidos");
  return parsed.data;
}

export function monthParam(req: NextRequest): string {
  const month = req.nextUrl.searchParams.get("month") || getCurrentMonth();
  if (!MONTH_RE.test(month)) throw new ApiError(400, "Mês inválido");
  return month;
}

export async function enforceRateLimit(req: Request, name: string, limit: number, extraKey?: string) {
  const keys = [getRateLimitKey(req, name), ...(extraKey ? [`${name}:${extraKey}`] : [])];
  for (const key of keys) {
    const { allowed, retryAfter } = await rateLimit(key, limit, 60_000);
    if (!allowed) {
      throw new ApiError(429, "Muitas tentativas. Tente novamente em instantes.", { "Retry-After": String(retryAfter) });
    }
  }
}

export function isPrismaError(e: unknown, code: string): boolean {
  return typeof e === "object" && e !== null && "code" in e && e.code === code;
}
